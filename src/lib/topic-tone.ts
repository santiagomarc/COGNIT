import type { TopicMastery } from './analytics';

export function topicTone(
  topic: TopicMastery
): 'mastered' | 'lapsed' | 'ink' {
  if ((topic.lapse_rate ?? 0) >= 0.3) {
    return 'lapsed';
  }

  if (topic.mastered_share >= 0.7) {
    return 'mastered';
  }

  return 'ink';
}