import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, FONT_SIZE, SPACING, FONTS, BORDER_RADIUS } from '../../constants/theme';

interface TaskItem {
  id: string | number;
  time?: string;
  title: string;
  eventName?: string;
  status?: string;
}

interface TodayTaskCardProps {
  date: number;
  month: string;
  taskCount: number;
  agendaCount?: number;
  tasks: TaskItem[];
  onTaskPress?: (id: string | number) => void;
}

export const TodayTaskCard: React.FC<TodayTaskCardProps> = ({
  date,
  month,
  taskCount,
  agendaCount = 0,
  tasks,
  onTaskPress,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.content}>
        <View style={styles.dateArea}>
          <Text style={styles.dateNumber}>{date}</Text>
          <Text style={styles.dateMonth}>{month}</Text>
        </View>

        <View style={styles.body}>
          <View style={styles.pillsRow}>
            <View style={styles.pill}><Text style={styles.pillText}>{taskCount} Task</Text></View>
            {agendaCount > 0 && <View style={styles.pill}><Text style={styles.pillText}>{agendaCount} Agenda</Text></View>}
          </View>

          <View style={styles.taskList}>
            {tasks.map((t) => (
              <TouchableOpacity
                key={String(t.id)}
                style={styles.taskRow}
                activeOpacity={0.7}
                onPress={() => onTaskPress && onTaskPress(t.id)}
              >
                <View style={styles.timeBadge}><Text style={styles.timeText}>{t.time || ''}</Text></View>
                <View style={styles.taskInfo}>
                  <Text style={styles.taskTitle}>{t.title}</Text>
                  {t.eventName ? <Text style={styles.eventName}>{t.eventName}</Text> : null}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 30,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    width: '100%',
    alignSelf: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  content: { flexDirection: 'row', alignItems: 'flex-start' },
  dateArea: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: SPACING.md,
    marginRight: SPACING.md,
  },
  dateNumber: { fontSize: 24, fontFamily: FONTS.bold, color: COLORS.textWhite },
  dateMonth: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.medium, color: COLORS.textWhite, marginTop: -4 },
  body: { flex: 1 },
  pillsRow: { flexDirection: 'row', gap: SPACING.xs, marginBottom: SPACING.sm },
  pill: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs, backgroundColor: COLORS.backgroundSecondary, borderRadius: BORDER_RADIUS.full },
  pillText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.medium, color: COLORS.text },
  taskList: { marginTop: SPACING.xs },
  taskRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.sm },
  timeBadge: { minWidth: 72, backgroundColor: COLORS.backgroundSecondary, paddingVertical: SPACING.xs, paddingHorizontal: SPACING.sm, borderRadius: BORDER_RADIUS.sm, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
  timeText: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.bold, color: COLORS.primary },
  taskInfo: { flex: 1 },
  taskTitle: { fontSize: FONT_SIZE.sm, fontFamily: FONTS.bold, color: COLORS.text },
  eventName: { fontSize: FONT_SIZE.xs, fontFamily: FONTS.regular, color: COLORS.textSecondary, marginTop: 4 },
});
