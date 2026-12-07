import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import PropTypes from 'prop-types';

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
            <TableCell>Entry</TableCell>
            <TableCell>User</TableCell>
            <TableCell>Contest</TableCell>
            <TableCell align="right">Average</TableCell>
            {showInContest && <TableCell>In contest</TableCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {candidates.map(
            ({
              average, contestName, entryId, entryName, inContest, user,
            }) => (
              <TableRow key={entryId}>
                <TableCell>{entryName}</TableCell>
                <TableCell>{`u/${user}`}</TableCell>
                <TableCell>{contestName}</TableCell>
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
      contestName: PropTypes.string,
      entryId: PropTypes.string.isRequired,
      entryName: PropTypes.string,
      inContest: PropTypes.bool,
      user: PropTypes.string,
    }),
  ).isRequired,
  showInContest: PropTypes.bool.isRequired,
};

export default CandidatesTable;
