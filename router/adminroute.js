const { VideoValidation, SeriesValidation, LoginValidation, AdminValidation, AdminUpdateValidation, ArticleValidation, SeasonValidation, AuthorValidation, CategoryValidation, EpisodeValidation, PromptValidation } = require('../utils/admins.validation');
const SuperAdmin = require('../middlewares/superadmin')
const protect = require('../middlewares/protect')
const router = require('express').Router();
const express = require("express");

const {
    isLogin,
    UserList,
    Dashboard,
    AdminList,
    AdminEdit,
    AdminLogin,
    GetItemUrl,
    DeleteUser,
    UserSearch,
    AdminUpdate,
    AdminDelete,
    AdminLogout,
    AdminCreate,
    WordCounter,
    AdminProfile,
    Verification,
    FileUploader,
    UpdateProfile,
    UpdateUserTour,
    AdminDashboard,
} = require('../controllers/AdminController');

const {
    AddCategory,
    EditCategory,
    ListCategory,
    DeleteCategory,
    UpdateCategory,
    SubCategoryList,
    DropdownCategory,
    TopicCategoryList,
    AdminListCategory,
    ArticleListCategory,
    AdminSearchCategory,
    AdminSubCategoryList,
    DropdownTopicCategory,
    ListCategoryBasedOnType,
} = require('../controllers/CategoryController');

const {
    AddVideo,
    AddAsset,
    ListVideo,
    EditVideo,
    AddEpisode,
    EpisodeList,
    DeleteFile,
    DeleteVideo,
    EditEpisode,
    UpdateVideo,
    GetDocsUrl,
    GetVideoUrl,
    GetAudioUrl,
    UpdateEpisode,
    DeleteEpisode,
    SearchEpisode,
    SearchVideos,
    VideoAssetList,
    AddEpisodeAsset,
} = require('../controllers/VideoController');

const {
    AddSeries,
    ListSeries,
    EditSeries,
    UpdateSeries,
    DeleteSeries,
    SearchSeries,
    DropdownSeries,
    RecomendedSeries,
    UpdateRecomendedSeries
} = require('../controllers/SeriesController');


const {
    AddSeason,
    EditSeason,
    UpdateSeason,
    DeleteSeason,
    SeriesSeasonList
} = require('../controllers/SeasonController');

const {
    AddArticle,
    EditArticle,
    ArticleList,
    DeleteArticle,
    UpdateArticle,
} = require('../controllers/ArticleController');

const {
    AddAuthor,
    AuthorList,
    EditAuthor,
    DeleteAuthor,
    UpdateAuthor,
    AdminAuthorList,
    UpdateFeaturedAuthor
} = require('../controllers/AuthorController');

const {
    AddPrompt,
    PromptList,
    PromptEdit,
    UpdatePrompt,
    DeletePrompt,
    PromptListForUser,
} = require('../controllers/PromptController');

const {
    WebHooks,
    CreatePayment,
    paymentLinkSuccess,
    CancelSubscription,
    UpgradeSubscription
} = require('../controllers/PaymentController');

const {
    HomeVideos,
    HomeVideosList,
    DeleteHomeVideos,
} = require('../controllers/ContentController');

router.post('/v1/api/admin/login', LoginValidation, AdminLogin);
router.post('/v1/api/admin/logout', protect, AdminLogout);

//user routes
router.get('/v1/api/admin/islogin', protect, isLogin);
router.get('/v1/api/admin/users/list', protect, UserList);
router.post('/v1/api/admin/dashboard', protect, Dashboard);
router.get('/v1/api/admin/user/search', protect, UserSearch);
router.get('/v1/api/admin/verification', protect, Verification);
router.get('/v1/api/admin/user/profile', protect, AdminProfile);
router.delete('/v1/api/admin/user/delete/:id', protect, DeleteUser);

// video upload home page
router.post('/v1/api/admin/upload/content', protect, HomeVideos);
router.get('/v1/api/admin/content/list', protect, HomeVideosList);
router.delete('/v1/api/admin/content/delete/:id', protect, DeleteHomeVideos);

//category routes
router.get('/v1/api/admin/category/list', protect, ListCategory);
router.get('/v1/api/admin/categories', protect, AdminListCategory);
router.get('/v1/api/admin/dashboard/info', protect, AdminDashboard);
router.get('/v1/api/admin/category/edit/:id', protect, EditCategory);
router.get('/v1/api/admin/subcategory/:id', protect, SubCategoryList);
router.get('/v1/api/admin/search/category', protect, AdminSearchCategory);
router.get('/v1/api/admin/dropdown/categories', protect, DropdownCategory);
router.get('/v1/api/admin/dropdown/topics', protect, DropdownTopicCategory);
router.get('/v1/api/admin/subcategories/:id', protect, AdminSubCategoryList);
router.put('/v1/api/admin/category/update/:id', protect, CategoryValidation, UpdateCategory);
router.delete('/v1/api/admin/category/delete/:id', protect, DeleteCategory);
router.get('/v1/api/admin/topics/category/list', protect, TopicCategoryList);
router.get('/v1/api/admin/category/type/:type', protect, ListCategoryBasedOnType);
router.get('/v1/api/admin/article/categories/list', protect, ArticleListCategory);
router.post('/v1/api/admin/category/create', protect, CategoryValidation, AddCategory);

//video controllers
router.get('/v1/api/admin/video/list', protect, ListVideo);
router.get('/v1/api/admin/video/edit/:id', protect, EditVideo);
router.put('/v1/api/admin/video/asset/add/:id', protect, AddAsset);
router.delete('/v1/api/admin/video/delete/:id', protect, DeleteVideo);
router.get('/v1/api/admin/video/assets/:id', protect, VideoAssetList);
router.post('/v1/api/admin/video/create', protect, VideoValidation, AddVideo);
router.put('/v1/api/admin/video/update/:id', protect, VideoValidation, UpdateVideo);

//episode controllers
router.get('/v1/api/admin/search/videos', protect, SearchVideos);
router.get('/v1/api/admin/search/episode', protect, SearchEpisode);
router.get('/v1/api/admin/episode/edit/:id', protect, EditEpisode);
router.get('/v1/api/admin/season/:id/episodes', protect, EpisodeList);
router.delete('/v1/api/admin/episode/delete/:id', protect, DeleteEpisode);
router.put('/v1/api/admin/episode/asset/add/:id', protect, AddEpisodeAsset);
router.post('/v1/api/admin/episode/create', protect, EpisodeValidation, AddEpisode);
router.put('/v1/api/admin/episode/update/:id', protect, EpisodeValidation, UpdateEpisode);

//series controllers
router.get('/v1/api/admin/series/list', protect, ListSeries);
router.get('/v1/api/admin/series/search', protect, SearchSeries);
router.get('/v1/api/admin/series/edit/:id', protect, EditSeries);
router.get('/v1/api/admin/dropdown/series', protect, DropdownSeries);
router.delete('/v1/api/admin/series/delete/:id', protect, DeleteSeries);
router.get('/v1/api/admin/recomended/series', RecomendedSeries);
router.put('/v1/api/admin/series/recomemded/:id', protect, UpdateRecomendedSeries);
router.post('/v1/api/admin/series/create', protect, SeriesValidation, AddSeries);
router.put('/v1/api/admin/series/update/:id', protect, SeriesValidation, UpdateSeries);

//series controllers
router.get('/v1/api/admin/season/edit/:id', protect, EditSeason);
router.delete('/v1/api/admin/season/delete/:id', protect, DeleteSeason);
router.get('/v1/api/admin/series/:id/seasons', protect, SeriesSeasonList);
router.post('/v1/api/admin/season/create', protect, SeasonValidation, AddSeason);
router.put('/v1/api/admin/season/update/:id', protect, SeasonValidation, UpdateSeason);
//series controllers
router.get('/v1/api/admin/article/list', protect, ArticleList);
router.get('/v1/api/admin/article/list/:id', protect, EditArticle);
router.put('/v1/api/admin/article/update/:id', protect, UpdateArticle);
router.delete('/v1/api/admin/article/delete/:id', protect, DeleteArticle);
router.post('/v1/api/admin/article/create', protect, ArticleValidation, AddArticle);
//delete files
router.post('/v1/api/admin/delete/file', protect, DeleteFile);

//common apis from admin panel
router.post('/v1/api/admin/file/uploader', FileUploader);
router.get('/v1/api/admin/adminlist', protect, AdminList);
router.get('/v1/api/admin/item/file/:type/:id', protect, GetItemUrl);
router.get('/v1/api/admin/adminedit/:id', protect, SuperAdmin, AdminEdit);
router.put('/v1/api/admin/adminupdate/:id', protect, SuperAdmin, AdminUpdate);
router.delete('/v1/api/admin/admindelete/:id', protect, SuperAdmin, AdminDelete);
router.post('/v1/api/admin/create', protect, SuperAdmin, AdminValidation, AdminCreate);
//authors api
router.get('/v1/api/admin/authors', protect, AuthorList);
router.get('/v1/api/admin/authors/edit/:id', protect, EditAuthor);
router.get('/v1/api/admin/authors/list', protect, AdminAuthorList);
router.delete('/v1/api/admin/authors/delete/:id', protect, DeleteAuthor);
router.post('/v1/api/admin/authors/create', protect, AuthorValidation, AddAuthor);
router.put('/v1/api/admin/authors/featured/update/:id', protect, UpdateFeaturedAuthor);
router.put('/v1/api/admin/authors/update/:id', protect, AuthorValidation, UpdateAuthor);
//prompt api
router.get('/v1/api/admin/prompt/list', protect, PromptList);
router.get('/v1/api/admin/prompt/edit/:id', protect, PromptEdit);
router.delete('/v1/api/admin/prompt/delete/:id', protect, DeletePrompt);
router.post('/v1/api/admin/prompt/create', protect, PromptValidation, AddPrompt);
router.put('/v1/api/admin/prompt/update/:id', protect, PromptValidation, UpdatePrompt);

router.put('/v1/api/admin/update/profile/:id', protect, AdminUpdateValidation, UpdateProfile);
router.get('/v1/api/admin/docs/url/:id', protect, GetDocsUrl);
router.get('/v1/api/admin/video/url/:id', protect, GetVideoUrl);
router.get('/v1/api/admin/audio/url/:id', protect, GetAudioUrl);
router.post('/v1/api/admin/update/user/tour', protect, UpdateUserTour);

// payment routes
router.post('/v1/api/admin/create/payment', protect, CreatePayment);
router.post('/v1/api/admin/update/payment', protect, UpgradeSubscription);
router.post('/v1/api/admin/payment/link/success', protect, paymentLinkSuccess);
router.get('/v1/api/admin/subscription/cancel/:id', protect, CancelSubscription);
router.get('/v1/api/admin/counter', protect, WordCounter);
router.post('/webhooks', express.raw({ type: 'application/json' }), WebHooks);


module.exports = router;