const http = require("http");
const { Server } = require("socket.io");

const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// conexão com banco
const db = mysql.createConnection({
  host: process.env.MYSQLHOST,
  user: process.env.MYSQLUSER,
  password: process.env.MYSQLPASSWORD,
  database: process.env.MYSQLDATABASE,
  port: process.env.MYSQLPORT
});

db.connect(err => {
  if (err) {
    console.log("Erro ao conectar:", err);
  } else {
    console.log("Conectado ao MySQL 🔥");
  }
});

// rota de cadastro
app.post("/cadastro", (req, res) => {
  const { nome, email, senha } = req.body;

  const sql = "INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)";

  db.query(sql, [nome, email, senha], (err, result) => {
    if (err) {
      return res.json({ erro: err });
    }
    res.json({ mensagem: "Usuário cadastrado com sucesso!" });
  });
});

// iniciar servidor
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*"
  }
});

io.on("connection", (socket) => {
  console.log("Usuário conectado:", socket.id);

  socket.on("mensagem", (msg) => {
    const { usuario, texto } = msg;

    // salvar no banco
    const sql = "INSERT INTO mensagens (usuario, mensagem) VALUES (?, ?)";
    db.query(sql, [usuario, texto], (err) => {
      if (err) {
        console.log("Erro ao salvar mensagem:", err);
      }
    });

    // enviar para todos
    io.emit("mensagem", msg);
  });

  socket.on("disconnect", () => {
    console.log("Usuário desconectado:", socket.id);
  });
});

app.get("/mensagens", (req, res) => {
  const sql = "SELECT * FROM mensagens ORDER BY data_envio ASC";

  db.query(sql, (err, result) => {
    if (err) {
      console.log("Erro ao buscar mensagens:", err);
      return res.json([]);
    }

    res.json(result);
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log("Servidor rodando 🚀");
});

app.post("/login", (req, res) => {
  const { email, senha } = req.body;

  const sql = "SELECT * FROM usuarios WHERE email = ? AND senha = ?";

  db.query(sql, [email, senha], (err, result) => {
    if (err) return res.json({ erro: err });

    if (result.length > 0) {
      res.json({
        sucesso: true,
        nome: result[0].nome
      });
    } else {
      res.json({
        sucesso: false,
        mensagem: "Email ou senha inválidos"
      });
    }
  });
});

app.get("/mensagens", (req, res) => {
  const sql = "SELECT * FROM mensagens ORDER BY data_envio ASC";

  db.query(sql, (err, result) => {
    if (err) {
      return res.json({ erro: err });
    }

    res.json(result);
  });
});