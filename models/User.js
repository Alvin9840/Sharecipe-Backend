//MongoDB user schema，存 name / email / image。

const { default: mongoose } = require('mongoose');

const userSchema = new mongoose.Schema({
    clerkId: {
        type: String,
        unique: true,
        sparse: true
    },
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    image: String
})

module.exports = mongoose.model('user', userSchema); 
