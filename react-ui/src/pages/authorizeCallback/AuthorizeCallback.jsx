/**
 * Respond to Reddit authorize API with error message (if failed) or navigation
 */

import Button from '@material-ui/core/Button';
import Typography from '@material-ui/core/Typography';
import { makeStyles } from '@material-ui/core/styles';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import useAuthState from '../../common/useAuthState';
import useRedditLogIn from '../../common/useRedditLogIn';
import { PageContainer } from '../../components';
import { getData } from '../../data/api';

const ACCESS_DENIED = 'access_denied';
const DATA_ERROR = 'data_error';

const useStyles = makeStyles({
  heading: {
    lineHeight: '64px',
  },
});

const retrieveAccessTokens = async (code) => {
  const tokens = await getData(`/accessToken/${code}`);
  return tokens;
};

/**
 * Resolve a path from the login state against this site, so only a path on this origin is
 * returned. Anything else, or a path that isn't a string, falls back to the home page.
 */
const toSameOriginPath = (path) => {
  if (typeof path !== 'string') {
    return '/';
  }

  try {
    const { origin } = window.location;
    const url = new URL(path, origin);
    if (url.origin !== origin) {
      return '/';
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch (e) {
    return '/';
  }
};

function AuthorizeCallback() {
  const [searchParams] = useSearchParams();
  const [errorMessage, setErrorMessage] = useState(null);
  const sendUserToAuthUrl = useRedditLogIn();
  const [{ nonce }, setAuthState] = useAuthState(0);
  const navigate = useNavigate();
  const classes = useStyles();

  const { code, error, state } = Object.fromEntries(searchParams);
  const getStateValues = () => {
    // Only trust state this browser created: no nonce means no login was started here
    if (!nonce) {
      return null;
    }

    try {
      return JSON.parse(window.atob(state))[nonce];
    } catch (e) {
      return null;
    }
  };
  const stateValues = getStateValues();
  const { redirectPath: statePath, ...scrollState } = stateValues || {};
  const redirectPath = toSameOriginPath(statePath);

  const redirect = (routerState) => {
    navigate(redirectPath, { replace: true, state: routerState });
  };

  const getErrorMessage = () => {
    switch (errorMessage) {
      case ACCESS_DENIED:
        return 'You must log in to your Reddit account to vote in contests. You may resume browsing, or try to log in again.';
      case DATA_ERROR:
        return 'An error occurred reading data from Reddit. Please try again or resume browsing until the error is fixed.';
      default:
        return '';
    }
  };

  useEffect(() => {
    if (error) {
      if (error === ACCESS_DENIED) {
        setErrorMessage(ACCESS_DENIED);
      }
      return;
    }

    if (!stateValues || !code) {
      setErrorMessage(DATA_ERROR);
      return;
    }

    retrieveAccessTokens(code)
      .then(({ username, ...authTokens }) => {
        if (!authTokens.accessToken || !authTokens.refreshToken) {
          setErrorMessage(DATA_ERROR);
          return;
        }

        setAuthState({ authTokens, username, isLoggedIn: true });

        navigate(redirectPath, { replace: true, state: scrollState });
      })
      // A failed exchange (e.g. Reddit refusing the server) would otherwise leave a blank page
      .catch(() => {
        setErrorMessage(DATA_ERROR);
      });
  }, []);

  return (
    errorMessage && (
      <PageContainer>
        <Typography className={classes.heading} variant="h6" component="h1">
          Sorry, something went wrong :(
        </Typography>
        <p>{getErrorMessage()}</p>
        <Button
          color="primary"
          onClick={() => {
            redirect();
          }}
        >
          Resume Browsing
        </Button>
        <Button
          color="primary"
          variant="contained"
          onClick={() => {
            sendUserToAuthUrl({ stateValues });
          }}
        >
          Try Again
        </Button>
      </PageContainer>
    )
  );
}

export default AuthorizeCallback;
