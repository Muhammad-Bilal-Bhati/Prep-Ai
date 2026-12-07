const mongoose = require('mongoose');
const InterviewSchema = new mongoose.Schema({
    userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    },
    techStack:{
        type:"string",
        required:true
    },
    difficulty:{
        type:"string",
        required:true,
        enum:["beginner","intermediate","advance"]
    },
    qaList:[{
        question:"string",
        userAnswer:"string",
        aiFeedback:"string",
        score:Number,
        timedOut:{
            type:Boolean,
            default:false
        }
    }],
    pendingQuestions:{
        type:[String],
        default:[]
    },
    totalQuestionsLimit:{
        type:Number,
        required:true,
        min:1
    },
    overAllScore:{
        type:Number,
        default:0
    },

    status:{
        type:"string",
        enum:["pending","completed"],
        default:"pending"
    }
},{
    timestamps:true
})

const InterviewModel = mongoose.model("Interview",InterviewSchema);

module.exports = InterviewModel;