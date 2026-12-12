const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const config = require("./config");
const errorHandler = require("./middleware/errorHandler");
const app = express();

const corsOptions = {
  origin(origin, callback) {
    if (config.clientOrigins === "*") {
      return callback(null, true);
    }

    if (!origin || config.clientOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: "*",
  credentials: false,
};

app.use(cors(corsOptions));
app.use(express.json());

const apiRoutes = express.Router();
apiRoutes.use(require("./routes/user"));
apiRoutes.use(require("./routes/course"));
apiRoutes.use(require("./routes/class"));
apiRoutes.use(require("./routes/reminder"));
apiRoutes.use(require("./routes/payment"));

// 同網域部署使用 /api；保留既有本機 API 路徑。
app.use("/api", apiRoutes);
app.use("/", apiRoutes);
app.use(errorHandler);

module.exports = app;
