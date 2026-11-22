import { addDays, startOfWeek } from './dates.js'
import { createEntry, createGratitude } from './entries.js'

// Вымышленные данные: вымышленные люди и ситуации. Строятся на текущую неделю.
export function buildDemoData(userId, todayISO) {
  const mon = startOfWeek(todayISO)
  const day = (n) => addDays(mon, n)
  const t = (n, i) => `${day(n)}T${String(8 + i).padStart(2, '0')}:00:00.000Z`

  const entries = [
    createEntry(userId, day(0), {
      time: '09:10',
      situation: 'Совещание: руководитель Игорь Петрович перенёс срок сдачи отчёта на среду',
      thoughts: 'Не успею, подведу команду',
      feelings: 'Тревога, раздражение',
      bodySensations: 'Сжатие в груди, напряжены плечи',
      urge: 'Хотелось отказаться от задачи',
      actions: 'Сделала паузу и составила список шагов',
      notes: 'Список помог. Спросить на встрече про тревогу перед сроками',
      createdAt: t(0, 1),
      updatedAt: t(0, 1),
    }),
    createEntry(userId, day(0), {
      time: '14:30',
      situation: 'Спор с коллегой Мариной про сроки проекта',
      thoughts: 'Она меня не слышит',
      feelings: 'Обида',
      createdAt: t(0, 2),
      updatedAt: t(0, 2),
    }),
    createEntry(userId, day(1), {
      time: '12:40',
      situation: 'Обед в одиночестве, никто не позвал',
      thoughts: 'Наверное, я лишняя',
      feelings: 'Грусть',
      statusOverride: 'done',
      createdAt: t(1, 1),
      updatedAt: t(1, 1),
    }),
    createEntry(userId, day(1), { time: '20:15', createdAt: t(1, 2), updatedAt: t(1, 2) }),
    createEntry(userId, day(2), {
      time: '11:05',
      situation: 'Сосед Виктор громко сверлил стену в выходной',
      thoughts: 'Он делает это нарочно',
      feelings: 'Злость, бессилие',
      bodySensations: 'Жар в лице, сжатые кулаки',
      urge: 'Пойти и накричать',
      actions: 'Надела наушники и ушла гулять',
      notes: 'Через час злость прошла',
      createdAt: t(2, 1),
      updatedAt: t(2, 1),
    }),
    createEntry(userId, day(3), {
      time: '18:20',
      situation: 'Подруга Алиса отменила встречу в последний момент',
      thoughts: 'Я ей не важна',
      createdAt: t(3, 1),
      updatedAt: t(3, 1),
    }),
  ]

  const gratitudes = [
    createGratitude(userId, day(0), 'Тёплый чай на балконе', { createdAt: t(0, 3) }),
    createGratitude(userId, day(0), 'Коллега Ольга принесла печенье', { createdAt: t(0, 4) }),
    createGratitude(userId, day(2), 'Солнечное утро и тихая прогулка', { createdAt: t(2, 3) }),
    createGratitude(userId, day(2), 'Звонок от сестры Веры', { createdAt: t(2, 4) }),
    createGratitude(userId, day(2), 'Вкусный суп на ужин', { createdAt: t(2, 5) }),
    createGratitude(userId, day(4), 'Закончилась сложная неделя', { createdAt: t(4, 1) }),
  ]

  return { entries, gratitudes }
}
