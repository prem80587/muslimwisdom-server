require("colors");
const os = require('os');
require("dotenv").config();
const cors = require("cors");
const path = require("path");
const helmet = require("helmet");
const express = require("express");
const cluster = require("cluster");
const router = require("./router/route");
const bodyParser = require("body-parser");
const connectionDB = require("./db/config");
const chatroute = require("./router/chatroute");
const totalCPUs = os.cpus().length;
const cookieParser = require("cookie-parser");
const fileUpload = require("express-fileupload");
const adminroute = require("./router/adminroute");
const errorHandler = require("./middlewares/errorHandler");

if (cluster.isWorker) {
    for (let i = 0; i < totalCPUs; i++) {
        cluster.fork();
    }

    cluster.on("exit", (worker, code, signal) => {
        cluster.fork();
    });
} else {

    const app = express();
    connectionDB();

    const port = process.env.PORT;

    app.use(helmet({
        crossOriginResourcePolicy: false,
    }));
    app.use(bodyParser.urlencoded({ limit: "50mb", extended: true }));
    app.use('/webhooks', express.raw({ type: 'application/json' }));
    app.use(bodyParser.json({ limit: "50mb" }));
    app.use(cookieParser());
    app.use(function (req, res, next) {
        res.setHeader("Access-Control-Allow-Credentials", true);
        res.setHeader("X-Frame-Options", "DENY");
        res.setHeader("Content-Security-Policy", `default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; frame-src 'self';`);
        res.setHeader('Access-Control-Allow-Origin', '*');
        next();
    });
    app.use(express.static(path.join(__dirname, "../client/build")));
    app.use("/uploads", express.static(path.join(__dirname, "uploads")));

    app.use(
        cors({
            origin: [process.env.ORIGIN_URL],
            methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            credentials: true,
        })
    );

    app.use(fileUpload());
    app.use(router).use(adminroute).use(chatroute);
    app.get("/*", function (req, res) {
        res.sendFile(path.join(__dirname, "../client/build/", "index.html"));
    });
    app.use(errorHandler);

    app.listen(port, () => {
        console.log(`Server started on ${port}`.blue.bold);
    });
    process.setMaxListeners(15);
    process.on("unhandledRejection", (error) => {
        console.log(`unhandledRejection:${error}`.red.bold);
    });
}
