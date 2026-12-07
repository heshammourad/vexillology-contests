import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import PropTypes from 'prop-types';

import types from '../../../common/types';
import { EntryThumbnail } from '../../../components';
import { getShortMonthName } from '../contests/contestFormUtils';

const getContestLabel = (contestDate, contestName) => `${getShortMonthName(contestDate)} - ${contestName}`;

const getQualification = (isTopThree, isTopContestantBest) => {
  if (isTopThree && isTopContestantBest) {
    return 'Both';
  }
  if (isTopThree) {
    return 'Top 3';
  }
  return isTopContestantBest ? 'Best flag' : '—';
};

/**
 * This year's Best of Year candidates, in contest month order, with each flag and how it
 * qualified. Once the contest is started, `showInContest` adds whether each one is in it.
 */
function CandidatesTable({ candidates, showInContest }) {
  if (!candidates.length) {
    return (
      <Typography color="text.secondary">
        No candidates yet. They come from this year&apos;s contests once their
        results are certified.
      </Typography>
    );
  }
  return (
    <TableContainer component={Paper}>
      <Table size="small" aria-label="Best of Year candidates">
        <TableHead>
          <TableRow>
            <TableCell align="center">Flag</TableCell>
            <TableCell>Entry</TableCell>
            <TableCell>User</TableCell>
            <TableCell>Contest</TableCell>
            <TableCell>Qualified by</TableCell>
            <TableCell align="right">Average</TableCell>
            {showInContest && <TableCell>In contest</TableCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {candidates.map(
            ({
              average,
              backgroundColor,
              contestDate,
              contestName,
              entryId,
              entryName,
              imagePath,
              inContest,
              isTopContestantBest,
              isTopThree,
              user,
            }) => (
              <TableRow key={entryId}>
                <TableCell align="center">
                  <EntryThumbnail
                    backgroundColor={backgroundColor}
                    imagePath={imagePath}
                    name={entryName}
                  />
                </TableCell>
                <TableCell>{entryName}</TableCell>
                <TableCell>{`u/${user}`}</TableCell>
                <TableCell>
                  {getContestLabel(contestDate, contestName)}
                </TableCell>
                <TableCell>
                  {getQualification(isTopThree, isTopContestantBest)}
                </TableCell>
                <TableCell align="right">{average}</TableCell>
                {showInContest && (
                  <TableCell>{inContest ? 'Yes' : 'No'}</TableCell>
                )}
              </TableRow>
            ),
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

CandidatesTable.propTypes = {
  candidates: PropTypes.arrayOf(
    PropTypes.shape({
      average: PropTypes.string,
      backgroundColor: types.backgroundColor,
      contestDate: PropTypes.string.isRequired,
      contestName: PropTypes.string,
      entryId: PropTypes.string.isRequired,
      entryName: PropTypes.string,
      imagePath: PropTypes.string.isRequired,
      inContest: PropTypes.bool,
      isTopContestantBest: PropTypes.bool,
      isTopThree: PropTypes.bool,
      user: PropTypes.string,
    }),
  ).isRequired,
  showInContest: PropTypes.bool.isRequired,
};

export default CandidatesTable;
