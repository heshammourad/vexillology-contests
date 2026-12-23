const cluster = require('cluster');
// Heroku sets WEB_CONCURRENCY from the dyno's memory; os.cpus() reports the
// host's cores (8 on a 512 MB Basic dyno), which overcommits memory.
const numWorkers = Math.max(1, parseInt(process.env.WEB_CONCURRENCY, 10) || 1);
const path = require('path');

const cors = require('cors');
const express = require('express');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

const accessToken = require('./api/accessToken');
const analyzeVotes = require('./api/analyzeVotes');
const {
  processUser,
  requireAuthentication,
  requireModerator,
  requireRole,
} = require('./api/authentication');
const bestOfYear = require('./api/bestOfYear');
const contest = require('./api/contest');
const contestSummary = require('./api/contestSummary');
const contests = require('./api/contests');
const dev = require('./api/dev');
const hallOfFame = require('./api/hallOfFame');
const images = require('./api/images');
const init = require('./api/init');
const manageContest = require('./api/manageContest');
const modContests = require('./api/modContests');
const reviewSubmissions = require('./api/reviewSubmissions');
const revokeToken = require('./api/revokeToken');
const staticContent = require('./api/staticContent');
const submission = require('./api/submission');
const { checkRequiredFields } = require('./api/validation');
const votes = require('./api/votes');
const UserPermissions = require('./db/userPermissions');
const { IS_DEV, BACKEND_PORT } = require('./env');
const { createLogger } = require('./logger');

const logger = createLogger('INDEX', {
  handleExceptions: true,
  handleRejections: true,
});

// Multi-process, sized to the dyno.
if (!IS_DEV && cluster.isMaster) {
  logger.info(
    `Node cluster master ${process.pid} is running with ${numWorkers} worker(s)`,
  );

  // Fork workers.
  for (let i = 0; i < numWorkers; i += 1) {
    cluster.fork();
  }

  cluster.on('exit', (worker, code, signal) => {
    logger.info(
      `Node cluster worker ${worker.process.pid} exited: code ${code}, signal ${signal}`,
    );
    // Follow the worker out rather than respawn it: a clean exit (code 0, from
    // the worker's SIGTERM/SIGINT shutdown) exits cleanly, and a crash exits 1
    // so Heroku restarts the whole dyno, healthy workers included, with its
    // crash backoff. Otherwise the master could stay up with no workers.
    if (!worker.exitedAfterDisconnect) {
      process.exit(code === 0 ? 0 : 1);
    }
  });
} else {
  const app = express();

  app.enable('trust proxy');
  app.use(({
    hostname, protocol, secure, url,
  }, res, next) => {
    const isOldDomain = hostname === 'vexillology-contests.herokuapp.com';
    if (!IS_DEV && (!secure || isOldDomain)) {
      const newDomain = isOldDomain ? 'www.vexillologycontests.com' : hostname;
      const redirectUrl = `https://${newDomain}${url}`;
      res.redirect(301, redirectUrl);
      logger.info(
        `Request: ${protocol}://${hostname}${url}, redirecting to ${redirectUrl}`,
      );
      return;
    }

    next();
  });

  const defaultDirectives = helmet.contentSecurityPolicy.getDefaultDirectives();
  app.use(
    helmet.contentSecurityPolicy({
      directives: {
        defaultSrc: [
          ...defaultDirectives['default-src'],
          '*.google.com',
          '*.googleapis.com',
          'streamable.com',
          '*.streamable.com',
        ],
        imgSrc: [
          ...defaultDirectives['img-src'],
          '*.amazonaws.com',
          '*.crwflags.com',
          '*.fotw.info',
          '*.googleapis.com',
          '*.imgur.com',
          '*.nocookie.net',
          '*.wikimedia.org',
        ],
        scriptSrc: [
          ...defaultDirectives['script-src'],
          '*.google.com',
          '*.gstatic.com',
        ],
      },
    }),
  );

  // Priority serve any static files.
  app.use(express.static(path.resolve(__dirname, '../react-ui/build')));

  const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 100,
  });
  app.use('/api', limiter);

  const modRouter = express.Router();
  modRouter.use(express.json());

  modRouter.all('*', requireModerator);
  modRouter.route('/analyzeVotes/:id').get(analyzeVotes.get);
  modRouter
    .route('/bestOfYear')
    .get(bestOfYear.get)
    .post(checkRequiredFields('prompt', 'voteEnd'), bestOfYear.post)
    .put(checkRequiredFields('prompt', 'voteEnd'), bestOfYear.put);
  modRouter
    .route('/contests')
    .get(modContests.getUncertified)
    .post(checkRequiredFields('name', 'date', 'prompt'), modContests.post);
  modRouter
    .route('/contests/:id')
    .get(modContests.getOne)
    .put(
      checkRequiredFields(
        'name',
        'date',
        'prompt',
        'submissionStart',
        'submissionEnd',
        'voteStart',
        'voteEnd',
      ),
      modContests.put,
    )
    .delete(modContests.delete);
  modRouter.route('/contestSchedule').get(modContests.getMonthSchedule);
  modRouter.route('/contestSummary').get(contestSummary.get);
  modRouter
    .route('/manageContest')
    .put(checkRequiredFields('id', 'resultsCertified'), manageContest.put);
  modRouter
    .route('/reviewSubmissions')
    .get(reviewSubmissions.get)
    .put(checkRequiredFields('id', 'status'), reviewSubmissions.put);

  const apiRouter = express.Router();
  apiRouter.use(express.json());

  apiRouter.get('/accessToken/:code', accessToken.get);
  apiRouter.get('/contests', contests.get);
  apiRouter.get('/contests/:contestId', processUser(false), contest.get);
  apiRouter.get('/hallOfFame', hallOfFame.get);
  apiRouter.get('/init', processUser(true), init.get);
  apiRouter.get('/revokeToken/:refreshToken', revokeToken.get);
  apiRouter.get('/staticContent/:id', staticContent.get);
  apiRouter
    .route('/submission')
    .get(processUser(false), submission.get)
    .post(
      requireRole(UserPermissions.PARTICIPATE_IN_CONTEST),
      checkRequiredFields('description', 'height', 'name', 'url', 'width'),
      submission.post,
    )
    .put(
      requireAuthentication,
      checkRequiredFields('id', 'submissionStatus'),
      submission.put,
    );
  apiRouter
    .route('/votes')
    .all(requireAuthentication, votes.all)
    .put(checkRequiredFields('contestId', 'entryId', 'rating'), votes.put)
    .delete(checkRequiredFields('contestId', 'entryId'), votes.delete);
  apiRouter.use('/mod', modRouter);

  if (IS_DEV) {
    apiRouter.route('/dev/contest').put(requireAuthentication, dev.contest);
    apiRouter.route('/dev/mod').put(requireAuthentication, dev.mod);
  }

  app.use('/api', apiRouter);

  const imageRouter = express.Router();
  imageRouter.get('/:image', images.get);
  app.use('/i', cors(), imageRouter);

  // All remaining requests return the React app, so it can handle routing.
  app.get('*', (request, response) => {
    response.sendFile(
      path.resolve(__dirname, '../react-ui/build', 'index.html'),
    );
  });

  const server = app.listen(BACKEND_PORT, () => {
    logger.info(
      `Node ${
        IS_DEV ? 'dev server' : `cluster worker ${process.pid}`
      }: listening on port ${BACKEND_PORT}`,
    );
  });

  // Let in-flight requests finish, but don't wait on idle keep-alive
  // connections (e.g. from the dev proxy) or hang past a few seconds
  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
    server.closeIdleConnections();
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
  process.once('SIGUSR2', shutdown);
}
