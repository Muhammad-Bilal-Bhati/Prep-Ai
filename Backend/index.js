const express = require('express');
const app = express();
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();
const connectDB = require('./src/Config/db');
const { connectRedis } = require('./src/Config/redis');
const interviewRoutes = require('./src/Routes/interviewRoute');
const authRoutes = require('./src/Routes/authRoutes');
app.use(cors());
app.use(express.json());

app.use("/api/interview", interviewRoutes);
app.use("/api/auth", authRoutes);
connectDB();
connectRedis();

const PORT = process.env.PORT || 5000;


app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});