const redis = require("redis");

const redisClient = redis.createClient({
    url: process.env.REDIS_URI || "redis://127.0.0.1:6379"
})

redisClient.on("error", (err) => {
    console.error("Redis error:", err);
});

const connectRedis = async ()=>{
    try{
        await redisClient.connect();
        console.log("Connected to Redis");
    }
    catch(err){
        console.error("Error connecting to Redis:", err);
    }
}

module.exports = { redisClient, connectRedis };