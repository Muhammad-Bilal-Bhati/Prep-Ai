const mongoose = require('mongoose');



const connectDB = async ()=>{
    try{
        const mongoURI = process.env.MONGOURI || "mongodb://127.0.0.1:27017/prepai"
        await mongoose.connect(mongoURI);
        console.log("Connected to MongoDB");
    }
    catch(err){
        console.error("Error connecting to MongoDB:", err);
    }
}

module.exports = connectDB;