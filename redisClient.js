const Redis = require('ioredis');
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const REDIS_TTL = 60 * 5; // 5 دقائق

// توليد مفاتيح حسب النوع (post أو comment) + target
function redisCountKey(type, target) {
  if (!target) throw new Error('Target is required for redisCountKey');
  return `likes:${type}:${target.toString()}:count`;
}

function redisMembersKey(type, target) {
  if (!target) throw new Error('Target is required for redisMembersKey');
  return `likes:${type}:${target.toString()}:members`;
}

// زيادة اللايك
async function incrLikes(type, target, user) {
  if (!target || !user)
    throw new Error('Target and User are required for incrLikes');
  const key = redisCountKey(type, target);
  await redis.incr(key);
  await redis.expire(key, REDIS_TTL);

  const membersKey = redisMembersKey(type, target);
  await redis.lpush(
    membersKey,
    JSON.stringify({ user: user.toString(), ts: Date.now() })
  );
  await redis.ltrim(membersKey, 0, 49); // آخر 50 لايك
  await redis.expire(membersKey, REDIS_TTL);
}

// إزالة لايك
async function decrLikes(type, target, user) {
  if (!target || !user)
    throw new Error('Target and User are required for decrLikes');
  const key = redisCountKey(type, target);

  const current = await redis.get(key);
  if (!current || parseInt(current) <= 0) {
    await redis.set(key, 0, 'EX', REDIS_TTL);
  } else {
    await redis.decr(key);
  }

  const membersKey = redisMembersKey(type, target);
  const list = await redis.lrange(membersKey, 0, -1);
  const newList = list.filter((item) => {
    try {
      const parsed = JSON.parse(item);
      return parsed.user !== user.toString();
    } catch (e) {
      return true;
    }
  });

  await redis.del(membersKey);
  if (newList.length) {
    await redis.rpush(membersKey, ...newList);
    await redis.expire(membersKey, REDIS_TTL);
  }
}

// قراءة عدد اللايكات
async function getLikesCount(type, target) {
  if (!target) return 0;
  const cached = await redis.get(redisCountKey(type, target));
  return cached !== null ? parseInt(cached) : 0;
}

// قراءة الـ recent likers
async function getRecentLikers(type, target, limit = 20) {
  if (!target) return [];
  const cached = await redis.lrange(
    redisMembersKey(type, target),
    0,
    limit - 1
  );
  return cached
    .map((j) => {
      try {
        return JSON.parse(j);
      } catch (e) {
        return null;
      }
    })
    .filter(Boolean);
}

module.exports = {
  redis,
  incrLikes,
  decrLikes,
  getLikesCount,
  getRecentLikers,
};
