const { default: mongoose } = require("mongoose")

const commentSchema = new mongoose.Schema({
    commentText: {
        type: String,
        required: true,
        trim: true
    },
    post: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'post',
        required: true
    },
    createdAt: String,
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    }
})


module.exports = mongoose.model('comment', commentSchema)
