const mongoose = require("mongoose");

const postSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // must match model name in user.js
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User", // consistent naming
      },
    ],
  },
  { timestamps: true } // adds createdAt & updatedAt automatically
);

// ---exporting post model ---
const Post = mongoose.model("Post", postSchema);
module.exports = Post;
