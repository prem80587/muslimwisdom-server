const WisdomScrap = require('../models/WisdomScrap')
const FileContent = require('../models/FileContent')
const Quaran = require('../models/Quaran')
const Scrap = require('../models/Scrap')
const puppeteer = require('puppeteer')
const OpenAIApi = require("openai")
const path = require('path')
const fs = require("fs")

const openai = new OpenAIApi({ apiKey: process.env.OPENAI_API_KEY });

exports.UploadFilesToDB = async (req, res, next) => {
    try {

        if (!req.body.links) {
            if (req.body.name === '' || !req.body.name) {
                return res.status(422).json({
                    success: false,
                    error: 'File title is must required!'
                });
            }
        }

        if (req.body?.links) {
            if (req.body?.links?.length > 0) {
                let arr = [];
                const { links } = req.body;
                links.map((item) => {
                    arr.push({ link: item.value, user: req.user._id, type: 'link' })
                })
                const created = await Scrap.insertMany(arr);
                return res.status(200).json({
                    success: true,
                    data: created
                });
            } else {
                return res.status(422).json({
                    success: false,
                    error: 'Please add any link!'
                })
            }
        }

        if (req.files) {
            const file = req.files.file;
            const name = new Date().getTime() + path.extname(file.name);

            const file_extension = path.extname(file.name);
            const checkFileTypes = ['.pdf', '.docx', '.txt'];
            if (!checkFileTypes.includes(file_extension)) {
                return res.status(422).json({ success: false, error: 'Invalid file format!' })
            }
            const uploadPath = path.join(__dirname, `../uploads/${name}`);

            await file.mv(uploadPath);
            const aapl10k = await openai.files.create({
                file: fs.createReadStream(uploadPath),
                purpose: "assistants",
            });
            fs.unlinkSync(uploadPath)
            const createdFile = await Scrap.create({ user: req.user._id, file: uploadPath, title: name, name: req.body.name, status: 1, local: uploadPath, file_id: aapl10k?.id, islive: true });

            const vectorStore = await openai.beta.vectorStores.create({
                name: "Data visualizer & Search",
                file_ids: [aapl10k?.id]
            });

            const assistant = await openai.beta.assistants.create({
                name: "Document Analyst Assistant",
                instructions: "You are great at creating beautiful data visualizations. You analyze data present in .pdf, .doc, docx, .txt files, understand trends, and come up with data visualizations relevant to those trends. You also share a brief text summary of the trends observed.",
                model: "gpt-4-turbo",
                tools: [{ type: "file_search" }],
            });

            await openai.beta.assistants.update(assistant.id, {
                tool_resources: { file_search: { vector_store_ids: [vectorStore.id] } },
            });

            await Scrap.updateOne({ _id: createdFile?._id }, { vector_id: vectorStore?.id, assistant: assistant.id });


            return res.status(200).send({
                success: true,
                msg: 'File uploaded successfully!'
            });

        } else {
            return res.status(422).json({
                success: false,
                error: 'Please select any file!'
            })
        }
    } catch (err) {
        next(err)
    }
}

exports.UploadedSingleFile = async (req, res, next) => {
    try {
        const file = await Scrap.findById(req.params.id);
        if (!file) {
            return res.status(404).json({
                success: false,
                error: 'File does not exist!'
            })
        }
        return res.status(200).json({
            success: true,
            data: file
        })

    } catch (err) {
        next(err)
    }
}

exports.UpdateUploadedFile = async (req, res, next) => {
    try {
        const file = await Scrap.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!file) {
            return res.status(404).json({
                success: false,
                error: 'File does not exist!'
            })
        }
        return res.status(200).json({
            success: true,
            data: file
        })

    } catch (err) {
        next(err)
    }
}

exports.UploadedFilesToDBList = async (req, res, next) => {
    try {
        const files = await Scrap.find({ user: req.user._id }).sort({ _id: -1 });
        return res.status(200).json({
            success: true,
            data: files
        })

    } catch (err) {
        next(err)
    }
}

exports.TrainFile = async (req, res, next) => {
    try {
        const isFile = await Scrap.findOne({ _id: req.params.id, status: 0 });
        if (!isFile) {
            return res.status(404).json({
                success: false,
                error: 'File does not exist!'
            })
        }

        const file = await openai.files.create({
            file: fs.createReadStream(path.join(__dirname + '/' + isFile?.title)),
            purpose: "assistants",
        });

        const name = `${isFile?.title}-${req.user.firstname}-Data visualizer`;
        const assistant = await openai.beta.assistants.create({
            name: name,
            instructions: "You are capable of opening and analyzing the file, And carry out the requested task . Figure out the content and provide instructions and fetch related data. do not write document line keep in mind.",
            model: "gpt-4-turbo",
            tools: [{ "type": "retrieval" }, { type: "code_interpreter" }],
        });

        await openai.beta.assistants.files.create(assistant.id, { file_id: file.id });

        const updatedFile = await Scrap.findByIdAndUpdate(req.params.id, { file_id: file.id, assistant: assistant.id, status: 1, islive: true });

        const uploadPath = path.join(__dirname + '/' + isFile?.title);
        fs.unlink(uploadPath, function (err) {
            if (err) {
                return next(err);
            }
        });
        if (!updatedFile) {
            return res.status(400).json({
                success: false,
                error: 'Something went wrong!'
            })
        }

        const files = await Scrap.find({ user: req.user._id }).sort({ _id: -1 });
        return res.status(200).json({
            success: true,
            data: files
        })

    } catch (err) {
        next(err)
    }
}

exports.ChatWithTrainedFile = async (req, res, next) => {
    try {
        const isFile = await Scrap.findById(req.body.id);
        if (!isFile) {
            return res.status(500).json({
                success: false,
                error: 'File not found!'
            })
        }
        const messages = [];
        messages.push({
            role: "user",
            content: req.body.input,
            attachments: [{ file_id: isFile?.file_id, tools: [{ type: "file_search" }] }],
        },)


        const thread = await openai.beta.threads.create({ messages });
        const stream = openai.beta.threads.runs.stream(thread.id, {
            assistant_id: isFile?.assistant,
        }).on("textCreated", () => console.log("assistant >"))
            .on("toolCallCreated", (event) => console.log("assistant " + event.type))
            .on("messageDone", async (event) => {
                if (event.content[0].type === "text") {
                    const { text } = event.content[0];
                    const { annotations } = text;
                    const citations = [];

                    let index = 0;
                    for (let annotation of annotations) {
                        text.value = text.value.replace(annotation.text, "[" + index + "]");
                        const { file_citation } = annotation;
                        if (file_citation) {
                            const citedFile = await openai.files.retrieve(file_citation.file_id);
                            citations.push("[" + index + "]" + citedFile.filename);
                        }
                        index++;
                    }
                    return text.value
                }
            })

        for await (const chunk of stream) {
            if (chunk.event === 'thread.message.completed') {
                res.end();
            }
            if (chunk.data?.delta?.content) {
                res.write(chunk.data?.delta?.content[0]?.text?.value);
            }
        }
    } catch (err) {
        next(err)
    }
}

exports.SaveFileContent = async (req, res, next) => {
    try {
        req.body.user = req.user._id;
        await FileContent.create(req.body);
        return res.status(200).json({
            success: true,
        })
    } catch (err) {

    }
}
exports.DeleteTrainedFile = async (req, res, next) => {
    try {
        const isFile = await Scrap.findById(req.params.id);
        if (!isFile) {
            return res.status(404).json({
                success: false,
                error: 'File does not exist!'
            })
        }

        if (isFile.assistant && isFile.file_id) {
            await openai.files.del(isFile.file_id);
        }
        if (isFile.assistant) {
            await openai.beta.assistants.del(isFile.assistant);
        }
        await Scrap.findByIdAndDelete(req.params.id);

        return res.status(200).json({
            success: true,
            msg: 'File deleted!'
        })
    } catch (err) {
        next(err)
    }
}

exports.crawl = async (req, res, next) => {
    try {
        if (req.body.link.startsWith('www.')) {
            req.body.link = req.body.link.replace('www.', 'https://');
        }
        const url = req.body.link;
        const browser = await puppeteer.launch({ args: ["--no-sandbox", "--disabled-setupid-sandbox"] });
        const registry = {};
        let queue = [url];
        while (queue.length > 0) {
            const currentUrl = queue[queue.length - 1];
            const page = await browser.newPage();
            await page.goto(`${currentUrl}`, { waitUntil: 'networkidle0', timeout: 0 })
            registry[currentUrl] = await page.$eval("*", (el) => el.innerText);
            queue.pop();
            const hrefs = await page.$$eval("a", (anchorEls) => anchorEls.map((a) => a.href));
            const filteredHrefs = hrefs.filter(href => href.startsWith(url) && registry[href] === undefined)
            const uniqueHrefs = [...new Set(filteredHrefs)]
            queue = new Set(uniqueHrefs);
            queue = [...new Set(queue)];
            await page.close();
        }
        browser.close();
        const newdata = Object.values(registry).map((value) => value)
        const tfile = `${new Date().getTime()}-wisdom.txt`;
        const filepath = 'controllers/' + tfile;
        fs.writeFile(path.join(__dirname, tfile), JSON.stringify(newdata), function (err) {
            if (err) next(err);
        });

        await Scrap.findByIdAndUpdate(req.body.id, { local: filepath, title: tfile });

        const isFile = await Scrap.findOne({ _id: req.body.id, status: 0 });
        if (!isFile) {
            return res.status(404).json({
                success: false,
                error: 'File does not exist!'
            })
        }

        const file = await openai.files.create({
            file: fs.createReadStream(path.join(__dirname + '/' + isFile?.title)),
            purpose: "assistants",
        });
        fs.unlinkSync(path.join(__dirname + '/' + isFile?.title))

        const vectorStore = await openai.beta.vectorStores.create({
            name: "Resumes and Search",
            file_ids: file?.file_id
        });

        const assistant = await openai.beta.assistants.create({
            name: "Document Analyst Assistant",
            instructions: "You are great at creating beautiful data visualizations. You analyze data present in .pdf, .doc, docx, .txt files, understand trends, and come up with data visualizations relevant to those trends. You also share a brief text summary of the trends observed.",
            model: "gpt-4-turbo",
            tools: [{ type: "file_search" }],
        });

        await openai.beta.assistants.update(assistant.id, {
            tool_resources: { file_search: { vector_store_ids: [vectorStore.id] } },
        });

        await Scrap.updateOne({ _id: isFile?._id }, {
            status: 1,
            islive: true,
            file_id: file?.id,
            assistant: assistant.id,
            vector_id: vectorStore?.id,
        });

        const files = await Scrap.find({ user: req.user._id }).sort({ _id: -1 });
        return res.status(200).json({
            success: true,
            data: files
        })
    } catch (error) {
        console.log(error);
        next(error);
    }
}

const WisdomTrainLink = async (id) => {
    try {
        const isFile = await WisdomScrap.findOne({ _id: id, status: 0 });
        if (!isFile) {
            return res.status(404).json({
                success: false,
                error: 'File does not exist!'
            })
        }

        const file = await openai.files.create({
            file: fs.createReadStream(path.join(__dirname + '/' + isFile?.title)),
            purpose: "assistants",
        });

        const name = `Wisdom-Scrap-Data-visualizer`;
        const assistant = await openai.beta.assistants.create({
            name: name,
            instructions: "You are capable of opening and analyzing the file, And carry out the requested task . Figure out the content and provide instructions and fetch related data with provided links. do not write document line keep in mind.",
            model: "gpt-4-turbo",
            tools: [{ "type": "retrieval" }, { type: "code_interpreter" }],
        });

        await openai.beta.assistants.files.create(assistant.id, { file_id: file.id });

        const updatedFile = await WisdomScrap.findByIdAndUpdate(id, { file_id: file.id, assistant: assistant.id, status: 1, updateAt: new Date() });

        const uploadPath = path.join(__dirname + '/' + isFile?.title);
        if (!updatedFile) {
            return res.status(400).json({
                success: false,
                error: 'Something went wrong while deleting file!'
            })
        }
        console.log('done')
        return true;
    } catch (err) {
        console.log(err)
    }
}

const WisdomScrapFun = async () => {
    try {
        const url = 'https://muslimwisdom.net';
        const file = `wisdom-content.docx`;
        const filepath = path.join(__dirname + '/' + file);
        const isExist = await WisdomScrap.findOne({ type: 'link' });
        if (isExist) {
            if (isExist?.file_id) {
                await openai.beta.assistants.files.del(isExist.assistant, isExist.file_id);
            }
            if (isExist?.assistant) {
                await openai.beta.assistants.del(isExist.assistant);
            }
            await WisdomScrap.deleteOne({ _id: isExist._id });
        }
        const created = await WisdomScrap.create({ title: file, local: filepath, status: 0, link: url, type: 'link', description: null });
        WisdomTrainLink(created?.id)
    } catch (error) {
        console.log(error);
    }
}

// WisdomScrapFun();


const UploadQuaranFilesToDB = async () => {
    try {
        console.log('hello')
        await Quaran.create({ title: 'CV-Raman.pdf', status: 0, local: `controllers/CV-Raman.pdf` });
        console.log('File uploaded!')
    } catch (err) {
        console.log(err)
    }
}

// UploadQuaranFilesToDB();

const TrainQuaranFile = async () => {
    try {
        const isFile = await Quaran.findOne({ type: 'english', status: 0 });

        const file = await openai.files.create({
            file: fs.createReadStream(path.join(__dirname + '/' + isFile?.title)),
            purpose: "assistants",
        });

        const name = `Quaran-visualizer-${isFile?.title}`;
        const assistant = await openai.beta.assistants.create({
            name: name,
            instructions: "You are great at creating beautiful data visualizations. You analyze data present in .pdf, .doc, docx, .txt files, understand trends, and come up with data visualizations relevant to those trends. You also share a brief text summary of the trends observed.",
            model: "gpt-4-turbo",
            tools: [{ "type": "retrieval" }, { type: "code_interpreter" }],
        });

        await openai.beta.assistants.files.create(assistant.id, { file_id: file.id });

        await Quaran.findByIdAndUpdate(isFile?._id, { file_id: file.id, assistant: assistant.id, status: 1, islive: true });

        const uploadPath = path.join(__dirname + '/' + isFile?.title);
        fs.unlink(uploadPath, function (err) {
            if (err) {
                console.log(err);
            }
        });

        console.log('Done Process!')
    } catch (err) {
        console.log(err)
    }
}

// TrainQuaranFile()