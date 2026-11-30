import { useMemo } from 'react';
import { Box } from '@mui/material';
import { useAuth } from '../../../core/hooks/useAuth';
import { useClassroom } from '../../../core/hooks/useClassroom';
import { getWeekLogs } from '../services/conductService';
import { ScoreEntryForm } from './ScoreEntryForm';
import { ScoreLogsTable } from './ScoreLogsTable';

export function ScoreEntryPanel() {
  const { currentUser } = useAuth();
  const { dataset, selectedWeekId, addScoreLog, addBatchScoreLogs, deleteScoreLog } = useClassroom();

  const studentMap = useMemo(
    () => new Map(dataset.students.map((s) => [s.id, s])),
    [dataset.students],
  );

  const weekLogs = useMemo(
    () => getWeekLogs(dataset.scoreLogs, selectedWeekId),
    [dataset.scoreLogs, selectedWeekId],
  );

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', lg: '380px 1fr' },
        gap: 3,
        alignItems: 'start',
      }}
    >
      <ScoreEntryForm
        currentUser={currentUser}
        actorRole={currentUser?.role}
        selectedWeekId={selectedWeekId}
        students={dataset.students}
        criteria={dataset.criteria}
        onSubmitLog={addScoreLog}
        onSubmitBatchLogs={addBatchScoreLogs}
      />

      <ScoreLogsTable
        weekId={selectedWeekId}
        logs={weekLogs}
        studentMap={studentMap}
        currentUser={currentUser}
        onDeleteLog={deleteScoreLog}
      />
    </Box>
  );
}
