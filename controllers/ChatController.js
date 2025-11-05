const fs = require("fs")
const path = require("path")
const OpenAIApi = require("openai")
const PDFParser = require('pdf-parse')
const Author = require("../models/Author")
const CurrentPlan = require("../models/CurrentPlan")
const WisdomScrap = require('../models/WisdomScrap')
const ArticleContent = require("../models/ArticleContent")
const openai = new OpenAIApi({ apiKey: process.env.OPENAI_API_KEY });

exports.Chats = async (req, res, next) => {
	try {
		if (req.user === null || req.user === undefined) {
			res.clearCookie('token');
			return res.status(401).send({ redirect: true, location: '/login' });
		}

		if (req.user?.currentplan === null) {
			return res.status(401).send({ redirect: true, location: '/membership' });
		}
		if (req.user?.currentplan) {
			const userplan = await CurrentPlan.findById(req.user?.currentplan);
			if (userplan?.plankey === 'inquirers_pass_month') {
				return res.status(401).send({ success: false, msg: 'Please upgrade your plan!' });
			}
		}

		const message = [{ "role": "system", "content": "You are a helpful assistant." }, ...req.body.messages];

		const response = await openai.chat.completions.create({
			model: "gpt-4-turbo",
			messages: message,
			stream: true
		}, { responseType: 'stream' });

		for await (const chunk of response) {
			if (chunk.choices[0].finish_reason === 'stop') return res.end();
			const content = chunk.choices[0].delta?.content;
			res.write(content);
		}
	} catch (err) {
		next(err)
	}
}

exports.InsideChat = async (req, res, next) => {
	try {
		const isFile = await WisdomScrap.findOne({ type: 'link' });
		const thread = await openai.beta.threads.create();
		await openai.beta.threads.messages.create(thread.id, { role: "user", content: req.body.content + ' with related links' });
		const run = await openai.beta.threads.runs.create(thread.id, { assistant_id: isFile.assistant });
		const runStatus = await openai.beta.threads.runs.retrieve(thread.id, run.id);
		const retrieveRun = async () => {
			let keepRetrievingRun;
			while (runStatus.status !== "completed") {
				keepRetrievingRun = await openai.beta.threads.runs.retrieve(thread.id, run.id);
				if (keepRetrievingRun.status === "completed") {
					const messages = await openai.beta.threads.messages.list(thread.id);
					return res.status(200).json({
						success: true,
						data: messages?.data[0]?.content[0]?.text?.value
					})
					break;
				}
			}
		};
		retrieveRun();
	} catch (err) {
		next(err)
	}
}



// exports.InsideChat = async (req, res, next) => {
// 	try {
// 		if (req.user === null || req.user === undefined) {
// 			res.clearCookie('token');
// 			return res.status(401).send({ redirect: true, location: '/login' });
// 		}

// 		const search = req.body.content.toLowerCase();
// 		const series = await Series.find({ $text: { $search: search } }).select(['title', 'slug', 'type', 'description', 'isSeries'])


// 		const videos = await Video.find({ $text: { $search: search } }).populate('series', 'title slug').select(['title', 'slug', 'type', 'description', 'episode']);

// 		// const prompts = await Prompt.find({
// 		// 	$or: [{ keyword: regex }],
// 		// }).select(['title', 'slug', 'type', 'description']);

// 		res.status(200).json({
// 			success: true,
// 			data: [...series, ...videos]
// 		});

// 	} catch (err) {
// 		next(err)
// 	}
// }

exports.FeaturedAuthor = async (req, res, next) => {
	try {
		if (req.user === null || req.user === undefined) {
			res.clearCookie('token');
			return res.status(401).send({ redirect: true, location: '/login' });
		}

		const authors = await Author.find({ isFeatured: true });
		if (!authors?.length) {
			return res.status(401).json({
				success: false,
				error: 'Featured Scholars not exists!',
			})
		}

		return res.status(200).json({
			success: true,
			data: authors,
		})
	} catch (err) {
		next(err)
	}
}

exports.GenerateArticles = async (req, res, next) => {
	try {
		if (req.user === null || req.user === undefined) {
			res.clearCookie('token');
			return res.status(401).send({ redirect: true, location: '/login' });
		}

		const message = [
			{
				"role": "system",
				"content": "You are a helpful assistant, , whoes job is generate the article into many language."
			},
			{
				"role": "user",
				"content": `Write catchy intriguing article in full detail. Topic: ${req.body.topic}, using this tone :Religious, with industry:${req.body.industry}, Target response length ${+req.body.word} words. 

				Default language english. If you Detect the language of the topic and provide the entire response in that language. If multiple languages are detected, choose one language for the response..`
			}
		];

		const response = await openai.chat.completions.create({
			model: "gpt-3.5-turbo-16k",
			messages: message,
			temperature: 0.2,
			max_tokens: 12000,
			stream: true,
		}, { responseType: 'stream' });

		for await (const chunk of response) {
			if (chunk.choices[0].finish_reason === 'stop') return res.end();
			const content = chunk.choices[0].delta?.content;
			if (content === undefined) return res.end();
			res.write(content);
		}
	} catch (err) {
		next(err)
	}
}


exports.SaveUserArticles = async (req, res, next) => {
	try {
		if (req.user === null || req.user === undefined) {
			res.clearCookie('token');
			return res.status(401).send({ redirect: true, location: '/login' });
		}

		req.body.user = req.user._id;
		await ArticleContent.create(req.body);
		return res.status(200).json({ success: true })
	} catch (err) {
		next(err)
	}
}

exports.TranslateText = async (req, res, next) => {
	try {
		const contentChunks = splitIntoChunks(req.body.content);
		const language = req.body.language;

		for (const chunk of contentChunks) {
			const response = await openai.chat.completions.create({
				model: 'gpt-3.5-turbo-16k',
				messages: [
					{ role: 'system', content: 'Your task is to translate all text into requested language.' },
					{ role: 'user', content: `translate this into ${language} language : ${chunk}` }
				],
				temperature: 0.5,
				max_tokens: 12000,
				top_p: 1,
				frequency_penalty: 0,
				presence_penalty: 0,
				stream: true
			}, { responseType: 'stream' });


			for await (const chunk of response) {
				if (chunk.choices[0].finish_reason === 'stop') {
					// return res.end();
					break
				}
				const content = chunk.choices[0].delta?.content;
				res.write(content);
			}
		}

		res.end();
	} catch (error) {
		next(error);
	}
}

const splitIntoChunks = (content) => {
	const chunkSize = 10000;
	const chunks = [];

	for (let i = 0; i < content.length; i += chunkSize) {
		chunks.push(content.slice(i, i + chunkSize));
	}

	return chunks;
}

exports.QuaranResearch = async (req, res, next) => {
	try {
		let pdfPath = path.join(__dirname, 'quran-in-english.pdf');
		if (req.body.language === 'arabic') {
			pdfPath = path.join(__dirname, 'Arabic-Quran.pdf');
		}

		const searchTerm = req.body.input;
		extractTextFromPDF(pdfPath, searchTerm)
			.then(results => {
				if (results.length > 0) {
					return res.status(200).json({
						success: true,
						data: results
					})
				} else {
					return res.status(400).json({
						success: false,
						error: 'No results found!'
					})
				}
			})
			.catch(error => {
				return res.status(400).json({
					success: false,
					error: error
				})
			});
	} catch (err) {
		return next(err)
	}
}

async function extractTextFromPDF(pdfPath, searchTerm) {
	try {
		const dataBuffer = fs.readFileSync(pdfPath);
		const pdf = await PDFParser(dataBuffer);

		// Split the text into paragraphs
		const paragraphs = pdf.text.split(/\n\s*\n/);

		// Initialize an array to store the search results
		let searchResults = [];

		// Iterate over each paragraph
		let currentHeadingNumber = '';
		for (const paragraph of paragraphs) {
			const headingNumber = extractHeadingNumber(paragraph);
			const line = extractLineContainingTerm(paragraph, searchTerm);

			// Update the current heading number if found
			if (headingNumber !== '') {
				currentHeadingNumber = headingNumber;
			}

			// If line contains the search term, add it to the results
			if (line) {
				searchResults.push(`Chapter: ${currentHeadingNumber}\n ${line}` + '\n\n');
			}
		}

		return searchResults;
	} catch (error) {
		return [];
	}
}

function extractHeadingNumber(paragraph) {
	// Extract the heading number from the paragraph
	const headingNumber = paragraph.match(/^\d+/);
	return headingNumber ? headingNumber[0] : '';
}

function extractLineContainingTerm(paragraph, searchTerm) {
	// Check if the paragraph contains the searchTerm
	const lines = paragraph.split('\n').map(line => line.trim());
	for (const line of lines) {
		if (line.toLowerCase().includes(searchTerm.toLowerCase())) {
			return line;
		}
	}
	return null;
}

exports.QuaranSearchArabic = async (req, res, next) => {
	try {
		const searchTerm = req.body.input
		let filePath = path.join(__dirname, 'quran-uthmani.txt');
		const content = await searchFromTextFileArabic(filePath, searchTerm)
		if (content.length > 0) {
			return res.status(200).json({
				success: true,
				data: content
			})
		} else {
			return res.status(400).json({
				success: false,
				error: 'No results found!'
			})
		}
	} catch (err) {
		return next(err)
	}
}

const searchFromTextFileArabic = async (filePath, searchTerm) => {
	try {
		// Read the content of the file
		const text = fs.readFileSync(filePath, 'utf8');

		// Split the text into lines
		const lines = text.split('\n');

		// Initialize an empty string to store the sentence
		let sentence = '';

		// Iterate over each line
		for (const line of lines) {
			console.log(line, '\n\n')
			// Concatenate lines until the sentence containing the searchTerm is complete
			sentence += line.trim() + '\n';
			if (line.toLowerCase().includes(searchTerm.toLowerCase())) {
				// If the searchTerm is found, return the entire sentence
				return line.trim();
			}
		}

		return null; // If searchTerm not found in any line
	} catch (error) {
		return error;
	}
}

// Example usage


