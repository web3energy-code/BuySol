// ===== IMPORTS =====
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

// ===== CONFIG =====
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("DB Connected"))
.catch(err => console.log(err));

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_KEY,
  api_secret: process.env.CLOUD_SECRET
});

// ===== MODELS =====
const User = mongoose.model("User", new mongoose.Schema({
  email: String,
  password: String,
  username: String,
  bio: String,
  location: String,
  address: String,
  profilePic: String,
  rating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 }
}));

const Product = mongoose.model("Product", new mongoose.Schema({
  title: String,
  description: String,
  price: Number,
  currency: String,
  images: [String],
  seller: String
}));

const Order = mongoose.model("Order", new mongoose.Schema({
  buyer: String,
  seller: String,
  items: Array,
  total: Number,
  status: { type: String, default: "paid" },
  escrow: { type: String, default: "held" }
}));

// ===== IMAGE UPLOAD =====
const upload = multer({ dest: "uploads/" });

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const result = await cloudinary.uploader.upload(req.file.path);
    res.json({ url: result.secure_url });
  } catch (err) {
    res.status(500).json({ error: "Upload failed" });
  }
});

// ===== AUTH =====
app.post("/signup", async (req, res) => {
  const user = await User.create(req.body);
  res.json(user);
});

// ===== PROFILE =====
app.get("/user/:id", async (req, res) => {
  res.json(await User.findById(req.params.id));
});

app.put("/user/:id", async (req, res) => {
  res.json(await User.findByIdAndUpdate(req.params.id, req.body, { new: true }));
});

// ===== PRODUCTS =====
app.post("/product", async (req, res) => {
  const product = await Product.create(req.body);
  res.json(product);
});

app.get("/products", async (req, res) => {
  res.json(await Product.find());
});

// ===== ORDERS + ESCROW =====
app.post("/order", async (req, res) => {
  const order = await Order.create({
    ...req.body,
    status: "paid",
    escrow: "held"
  });
  res.json(order);
});

// ===== RELEASE FUNDS =====
app.post("/release/:id", async (req, res) => {
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { escrow: "released", status: "completed" },
    { new: true }
  );
  res.json(order);
});

// ===== RATING =====
app.post("/rate", async (req, res) => {
  const { sellerId, rating } = req.body;

  const seller = await User.findById(sellerId);

  const newTotal = seller.totalReviews + 1;
  seller.rating = ((seller.rating * seller.totalReviews) + rating) / newTotal;
  seller.totalReviews = newTotal;

  await seller.save();

  res.json(seller);
});

// ===== START SERVER =====
app.listen(5000, () => console.log("Server running"));
