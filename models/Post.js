//post schema，存內容、作者、likes、comments。

const { default: mongoose } = require("mongoose")


const postSchema = new mongoose.Schema({
    postType: {
        type: String,
        enum: ['text', 'recipe'],
        default: 'text'
    },
    postText: {
        type: String,
        required: true
    },
    createdAt: String,
    imageUrl: String,
    recipe: {
        title: String,
        servings: Number,
        prepTime: Number,
        cookTime: Number,
        ingredients: [String],
        instructions: [String]
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId, ref: 'user',
        required: true
    },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'user' }],
    comments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'comment' }]
})

module.exports = mongoose.model('post', postSchema)
