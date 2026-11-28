require("dotenv").config();
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;
const db = new Database(path.join(__dirname, "data", "nexus.sqlite"));
db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS products (
 id INTEGER PRIMARY KEY AUTOINCREMENT, game TEXT NOT NULL, title TEXT NOT NULL,
 price REAL NOT NULL, active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS orders (
 id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL,
 game TEXT NOT NULL, package_name TEXT NOT NULL, price REAL NOT NULL,
 player_id TEXT NOT NULL, server_id TEXT DEFAULT '', customer_contact TEXT NOT NULL,
 payment_method TEXT NOT NULL, proof_file TEXT DEFAULT '',
 status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS admins (
 username TEXT PRIMARY KEY, password_hash TEXT NOT NULL
);
`);

const count = db.prepare("SELECT COUNT(*) AS n FROM products").get().n;
if (!count) {
  const insert = db.prepare("INSERT INTO products (game,title,price) VALUES (?,?,?)");
  const seed = [
    ["Free Fire","100 Diamonds", 25000],["Free Fire","310 Diamonds", 70000],["Free Fire","520 Diamonds", 115000],
    ["PUBG Mobile","60 UC", 25000],["PUBG Mobile","325 UC", 120000],["PUBG Mobile","660 UC", 230000],
    ["Mobile Legends","86 Diamonds", 25000],["Mobile Legends","172 Diamonds", 48000],
    ["Genshin Impact","60 Genesis Crystals", 30000],["Honor of Kings","80 Tokens", 25000]
  ];
  const tx = db.transaction(rows => rows.forEach(x => insert.run(...x)));
  tx(seed);
}
const adminUser = process.env.ADMIN_USERNAME || "admin";
const adminPass = process.env.ADMIN_PASSWORD || "change-this-password";
if (!db.prepare("SELECT username FROM admins WHERE username=?").get(adminUser)) {
  db.prepare("INSERT INTO admins(username,password_hash) VALUES(?,?)").run(adminUser, bcrypt.hashSync(adminPass, 12));
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({limit:"1mb"}));
app.use(express.urlencoded({extended:true}));
app.use(session({
  secret: process.env.SESSION_SECRET || "dev-only-change-me",
  resave:false, saveUninitialized:false,
  cookie:{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",maxAge:8*60*60*1000}
}));
app.use(express.static(path.join(__dirname,"public")));
const upload = multer({
  dest:path.join(__dirname,"uploads"),
  limits:{fileSize:5*1024*1024},
  fileFilter:(req,file,cb)=>cb(null,["image/png","image/jpeg","application/pdf"].includes(file.mimetype))
});
const limiter = rateLimit({windowMs:15*60*1000,max:80});
app.use("/api/orders",limiter);

function admin(req,res,next){ if(req.session.admin) return next(); return res.status(401).json({error:"Admin login required"}); }
function storeConfig(){
 return {
  name:process.env.STORE_NAME || "NEXUS TOPUP",
  bank:process.env.BANK_NAME || "BCEL",
  accountName:process.env.ACCOUNT_NAME || "Set account name in .env",
  accountNumber:process.env.ACCOUNT_NUMBER || "Set account number in .env",
  note:process.env.PAYMENT_NOTE || "Pay the exact amount and include the order code."
 };
}
app.get("/api/config",(req,res)=>res.json(storeConfig()));
app.get("/api/products",(req,res)=>res.json(db.prepare("SELECT id,game,title,price FROM products WHERE active=1 ORDER BY game,id").all()));
app.post("/api/orders", (req,res)=>{
 const {productId,playerId,serverId="",contact,paymentMethod="BCEL One QR"}=req.body;
 const product=db.prepare("SELECT * FROM products WHERE id=? AND active=1").get(Number(productId));
 if(!product || !playerId || !contact || !["BCEL One QR","Bank transfer"].includes(paymentMethod))
   return res.status(400).json({error:"Please complete all required fields."});
 const code="NX"+Date.now().toString().slice(-8)+Math.floor(Math.random()*90+10);
 db.prepare(`INSERT INTO orders(code,game,package_name,price,player_id,server_id,customer_contact,payment_method)
 VALUES(?,?,?,?,?,?,?,?)`).run(code,product.game,product.title,product.price,String(playerId).slice(0,80),String(serverId).slice(0,40),String(contact).slice(0,100),paymentMethod);
 res.json({code,amount:product.price,paymentMethod});
});
app.post("/api/orders/:code/proof", upload.single("proof"), (req,res)=>{
 if(!req.file) return res.status(400).json({error:"Upload a PNG, JPG or PDF proof (max 5MB)."});
 const order=db.prepare("SELECT * FROM orders WHERE code=?").get(req.params.code);
 if(!order){fs.unlinkSync(req.file.path);return res.status(404).json({error:"Order not found"});}
 db.prepare("UPDATE orders SET proof_file=?,status='payment_submitted' WHERE code=?").run(req.file.filename,req.params.code);
 res.json({ok:true});
});
app.get("/api/orders/:code",(req,res)=>{
 const o=db.prepare("SELECT code,game,package_name,price,payment_method,status,created_at FROM orders WHERE code=?").get(req.params.code);
 if(!o) return res.status(404).json({error:"Order not found"});
 res.json(o);
});
app.post("/api/admin/login",(req,res)=>{
 const {username,password}=req.body;
 const a=db.prepare("SELECT * FROM admins WHERE username=?").get(username);
 if(!a || !bcrypt.compareSync(password||"",a.password_hash)) return res.status(401).json({error:"Invalid login"});
 req.session.admin=true; res.json({ok:true});
});
app.post("/api/admin/logout",admin,(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get("/api/admin/orders",admin,(req,res)=>res.json(db.prepare("SELECT * FROM orders ORDER BY id DESC LIMIT 300").all()));
app.patch("/api/admin/orders/:code",admin,(req,res)=>{
 const allowed=["pending","payment_submitted","paid","processing","completed","rejected"];
 if(!allowed.includes(req.body.status)) return res.status(400).json({error:"Invalid status"});
 db.prepare("UPDATE orders SET status=? WHERE code=?").run(req.body.status,req.params.code);
 res.json({ok:true});
});
app.get("/api/admin/products",admin,(req,res)=>res.json(db.prepare("SELECT * FROM products ORDER BY game,id").all()));
app.post("/api/admin/products",admin,(req,res)=>{
 const {game,title,price}=req.body;
 if(!game||!title||!Number.isFinite(Number(price))||Number(price)<=0) return res.status(400).json({error:"Invalid product"});
 const info=db.prepare("INSERT INTO products(game,title,price) VALUES(?,?,?)").run(game,title,Number(price));
 res.json({id:info.lastInsertRowid});
});
app.patch("/api/admin/products/:id",admin,(req,res)=>{
 const {active,price,title,game}=req.body;
 db.prepare("UPDATE products SET active=COALESCE(?,active),price=COALESCE(?,price),title=COALESCE(?,title),game=COALESCE(?,game) WHERE id=?")
 .run(active===undefined?null:(active?1:0),price===undefined?null:Number(price),title||null,game||null,Number(req.params.id));
 res.json({ok:true});
});
app.get("/uploads/:file",admin,(req,res)=>{
 const p=path.join(__dirname,"uploads",path.basename(req.params.file));
 if(!fs.existsSync(p)) return res.sendStatus(404);
 res.sendFile(p);
});
app.listen(PORT,()=>console.log(`NEXUS TOPUP running on port ${PORT}`));
