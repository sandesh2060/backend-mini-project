const express = require("express");
const app = express();
const userModel = require("./models/user");
const postModel = require("./models/posts");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const fs = require("fs");
const crypto = require("crypto");
const path = require("path");
const multerConfig = require("./config/multerconfig");
const upload = require("./config/multerconfig");

app.set("view engine", "ejs");
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));
// --- / route ---
app.get("/", (req, res) => {
  res.render("index");
});

// ---- profile route ----
app.get("/profile", isLoggedIn, async (req, res) => {
  let user = await userModel.findOne({ email: req.user.email }).populate({
    path: "posts",
    populate: { path: "user", select: "username name" },
  });
  console.log(user);
  res.render("profile", { user });
});

//-----profile upload route ----
app.get("/upload", isLoggedIn, (req, res) => {
  res.render("profileupload");
});
app.post("/upload", isLoggedIn, upload.single("image"), async (req, res) => {
  let user = await userModel.findOne({ email: req.user.email });
  user.profilepic = req.file.filename;
  await user.save();
  res.redirect("/profile");
});
// ---- post route ----
app.post("/post", isLoggedIn, async (req, res) => {
  let user = await userModel.findOne({ email: req.user.email });
  let post = await postModel.create({
    user: user._id,
    content: req.body.content,
  });
  user.posts.push(post._id);
  await user.save();
  res.redirect("/profile");
});

// ---- like route ----
app.get("/like/:id", isLoggedIn, async (req, res) => {
  let post = await postModel.findById(req.params.id).populate("user");
  if (!post.likes.includes(req.user.userid)) {
    post.likes.push(req.user.userid);
    await post.save();
  } else {
    post.likes.pull(req.user.userid);
    await post.save();
  }
  res.redirect("/profile");
});

// ---- edit route ----
app.get("/edit/:id", isLoggedIn, async (req, res) => {
  let post = await postModel.findById(req.params.id).populate("user");
  res.render("edit", { post });
});

// ---- update route ----
app.post("/update/:id", isLoggedIn, async (req, res) => {
  let post = await postModel.findById(req.params.id);
  post.content = req.body.content;
  await post.save();
  res.redirect("/profile");
});
// ---- login route ---
app.get("/login", (req, res) => {
  res.render("login");
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  let user = await userModel.findOne({ email });
  if (!user) return res.status(500).send("Something went wrong.");

  bcrypt.compare(password, user.password, function (err, result) {
    if (result) {
      let token = jwt.sign({ email: user.email, userid: user._id }, "secret");
      res.cookie("token", token);
      res.status(200).redirect("/profile");
    } else res.redirect("/login");
  });
});

// -----logout route ----
app.get("/logout", (req, res) => {
  res.clearCookie("token");
  res.redirect("/login");
});

// ----Is logged in function ----
function isLoggedIn(req, res, next) {
  if (!req.cookies.token) return res.redirect("/login");
  let data = jwt.verify(req.cookies.token, "secret");
  req.user = data;
  next();
}

// ------ register route ----
app.post("/register", async (req, res) => {
  const { username, name, age, email, password } = req.body;
  let user = await userModel.findOne({ email });
  if (user) return res.status(500).send("User already registered.");
  bcrypt.genSalt(10, function (err, salt) {
    bcrypt.hash(password, salt, async (err, hash) => {
      let user = await userModel.create({
        username,
        name,
        age,
        email,
        password: hash,
      });
      let token = jwt.sign({ email: user.email, userid: user._id }, "secret");
      res.cookie("token", token);
      res.send("User registered successfully.");
    });
  });
});

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
