const router = require('express').Router();
const protect = require('../middlewares/protect')

const {
    Chats,
    InsideChat,
    TranslateText,
    FeaturedAuthor,
    GenerateArticles,
    SaveUserArticles
} = require('../controllers/ChatController');

const {
    SinglePrompt,
    PromptListForUser,
    SearchPromptForUser,
} = require('../controllers/PromptController');

const {
    create,
    ChatPrompts,
    UserProjects,
    UpdateProject,
    FilterProject,
    SearchProject,
    DeleteProject,
    SaveChatHistory,
    UserLatestProject,
    InsideProjectPrompts,
    OutsideProjectPrompts,
} = require('../controllers/ProjectController');

const {
    crawl,
    TrainFile,
    UploadFilesToDB,
    SaveFileContent,
    DeleteTrainedFile,
    UpdateUploadedFile,
    UploadedSingleFile,
    ChatWithTrainedFile,
    UploadedFilesToDBList,
} = require('../controllers/ScrapController');


router.post('/v1/api/user/chats', protect, Chats);
router.post('/v1/api/user/inside/chats', protect, InsideChat);
router.post('/v1/api/user/translate/text', protect, TranslateText);
router.get('/v1/api/user/featured/authors', protect, FeaturedAuthor);

//prompt api
router.get('/v1/api/user/featured/contents/:id', protect, SinglePrompt);
router.get('/v1/api/user/featured/content/list', protect, PromptListForUser);
router.get('/v1/api/user/search/featured/content', protect, SearchPromptForUser);

//project api
router.post('/v1/api/user/project/create', protect, create);
router.get('/v1/api/user/filter/project', protect, FilterProject);
router.post('/v1/api/user/project/delete', protect, DeleteProject);
router.get('/v1/api/user/project/list/:type', protect, UserProjects);
router.get('/v1/api/user/latest/project', protect, UserLatestProject);
router.put('/v1/api/user/project/update/:id', protect, UpdateProject);
router.get('/v1/api/user/search/project/:type', protect, SearchProject);
router.post('/v1/api/user/create/chat/history', protect, SaveChatHistory);
router.get('/v1/api/user/project/inside/:id/prompts', protect, InsideProjectPrompts);
router.get('/v1/api/user/project/:id/:type/prompts', protect, OutsideProjectPrompts);
router.get('/v1/api/user/project/:id/:type/prompts', protect, ChatPrompts);

//project api
router.post('/v1/api/user/save/article', protect, SaveUserArticles);
router.post('/v1/api/user/generate/article', protect, GenerateArticles);

//scrape api
router.post('/v1/api/user/scrap/link', protect, crawl)
router.post('/v1/api/user/train/file', protect, UploadFilesToDB)
router.post('/v1/api/user/scrap/chat', protect, ChatWithTrainedFile)
router.post('/v1/api/user/save/scrap/chat', protect, SaveFileContent)
router.get('/v1/api/user/train/uploaded/file/:id', protect, TrainFile)
router.get('/v1/api/user/train/file/list', protect, UploadedFilesToDBList)
router.get('/v1/api/user/train/file/info/:id', protect, UploadedSingleFile)
router.put('/v1/api/user/train/file/update/:id', protect, UpdateUploadedFile)
router.delete('/v1/api/user/delete/trained/file/:id', protect, DeleteTrainedFile)


module.exports = router;