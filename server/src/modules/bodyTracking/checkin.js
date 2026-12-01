import { mexicoCityDayBounds, resolveTargetDate } from '../../logic.js';

const keys = ['creatineTaken', 'dietCompliant', 'zeroLiquidCalories'];
const target = date => mexicoCityDayBounds(resolveTargetDate(date));
const inDay = (userId, { start, end }) => ({ userId, date: { gte: start, lt: end } });

export async function readCheckin(db, userId, date) {
    const day = target(date);
    const logs = await db.bodyLog.findMany({
        where: inDay(userId, day),
        select: Object.fromEntries(keys.map(key => [key, true])),
    });
    return { date: day.dateStr, ...Object.fromEntries(keys.map(key => [key, logs.some(log => !!log[key])])) };
}

// Habit writers that may insert a BodyLog share the account lock with Diario.
export function withCheckinLock(db, userId, write) {
    return db.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
        return write(tx);
    });
}

export async function writeCheckin(tx, userId, date, habits) {
    const day = target(date);
    const data = Object.fromEntries(keys.filter(key => typeof habits[key] === 'boolean').map(key => [key, habits[key]]));
    if (Object.keys(data).length) {
        const existing = await tx.bodyLog.updateMany({ where: inDay(userId, day), data });
        if (existing.count === 0) {
            const now = new Date();
            const instant = +now >= +day.start && +now < +day.end ? now : new Date(+day.start + 12 * 3600000);
            await tx.bodyLog.create({ data: { userId, date: instant, ...data } });
        }
    }
    return readCheckin(tx, userId, day.dateStr);
}
