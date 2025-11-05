const { WatchLaterValid, PlaylistValidation, PlaylistItemValid, FavoriteValidation, WatchAgainValid, WatchItemValid, UpdateUserValid, LoginValidation, UserValidation, UpdateUserPassValid, ContactValidation, ReportValidation } = require('../utils/validation');
const protect = require('../middlewares/protect');
const router = require('express').Router();

const {
    login,
    register,
    UserLogout,
    GoogleSignup,
    ResetPassword,
    UserReportMail,
    CheckUserTrial,
    VerifyUserEmail,
    UserContactMail,
    ResendVerifyEmail,
    SendForgotPasswordLink,
} = require('../controllers/UserController');

const {
    CategoryList,
    ArticlesList,
    SingleArticle,
    CategoryVideo,
    CategoryContent,
    GuestHomeVideosList,
} = require('../controllers/frontend/CategoryController');

const {
    AddFavorite,
    AddWatchLater,
    DeleteFavorite,
    AddWatchHistory,
    DeleteWatchLater,
    UserFavoriteItems,
    WatchCritiqueItems,
    VideoQuaranResearch,
    UserWatchLaterItems,
    UserWatchHistoryItems,
} = require('../controllers/frontend/VideoController');

const {
    QuaranResearch,
    QuaranSearchArabic
} = require('../controllers/ChatController');

const {
    SeriesInfo,
    SingleEpisode,
    UserSeriesInfo,
    SubscribedItems,
    SubscribeUnSubscribeSeries
} = require('../controllers/frontend/SeriesController');

const {
    AppSearch,
    SeriesSorting,
    SearchContent,
    VideosSorting,
    AuthorContent
} = require('../controllers/frontend/SearchController');

const {
    PlayListList,
    CreatePlayList,
    AddItemsInPlayList,
    UserPlayListContent,
    DeleteItemsInPlayList,
} = require('../controllers/PlaylistController');

const {
    AddWatchAgain,
    UserWatchAgainList
} = require('../controllers/WatchAgainController');

const {
    SingleAuthor,
    ExpertAuthorList
} = require('../controllers/AuthorController');

const {
    TopicVideos,
    UpdateUserInfo,
    UpdateUserImage,
    GuesHomePageItem,
    UpdateUserPassword,
    UserWatchItemAction,
    UserContinueWatchItems,
    UserContinueWatchedItems,
    HomePageLatestSingleItem,
} = require('../controllers/frontend/UserController');

router.post('/v1/api/logout', protect, UserLogout);
router.post('/v1/api/google/signup', GoogleSignup);
router.post('/v1/api/login', LoginValidation, login);
router.post('/v1/api/verify/email', VerifyUserEmail);
router.post('/v1/api/reset/password', ResetPassword);
router.post('/v1/api/register', UserValidation, register);
router.post('/v1/api/resend/email/verify', ResendVerifyEmail);
router.post('/v1/api/forgot/password/link', SendForgotPasswordLink);
router.post('/v1/api/report/mail', ReportValidation, UserReportMail);
router.post('/v1/api/contact/mail', ContactValidation, UserContactMail);

// user profile routes
router.post('/v1/api/user/update/image', protect, UpdateUserImage);
router.put('/v1/api/user/update/info/:id', protect, UpdateUserValid, UpdateUserInfo);
router.put('/v1/api/user/update/password/:id', protect, UpdateUserPassValid, UpdateUserPassword);
router.get('/v1/api/user/check/trial', protect, CheckUserTrial);

// category list route
router.get('/v1/api/categories/list', CategoryList);

// user homepage api
router.get('/v1/api/topic/content/:id', TopicVideos);
router.get('/v1/api/user/latest/item', protect, HomePageLatestSingleItem);
router.get('/v1/api/user/continue/watching', protect, UserContinueWatchItems);
router.get('/v1/api/user/continue/watched', protect, UserContinueWatchedItems);

// singel category content
router.get('/v1/api/category/:slug', CategoryContent);

// single video
router.get('/v1/api/videos/:slug', CategoryVideo);

// episode route
router.get('/v1/api/episodes/:vslug', SingleEpisode);

//series api
router.get('/v1/api/seriesitem/:slug', SeriesInfo);
router.get('/v1/api/series/sorting/:text', SeriesSorting);
router.get('/v1/api/user/subscribed/series/:id', protect, UserSeriesInfo);
router.get('/v1/api/subscribe/series/:series/:status', protect, SubscribeUnSubscribeSeries);

//watchitems routes
router.post('/v1/api/user/video/duration/add', protect, WatchItemValid, UserWatchItemAction);

//watchlater routes
router.get('/v1/api/user/watchlater/items', protect, UserWatchLaterItems);
router.delete('/v1/api/delete/watchlater/:id', protect, DeleteWatchLater);
router.post('/v1/api/add/watchlater', protect, WatchLaterValid, AddWatchLater);

//watchlater routes
router.post('/v1/api/user/add/watchhistory', protect, AddWatchHistory);
router.get('/v1/api/user/watchhistory/list', protect, UserWatchHistoryItems);

//watch Again routes
router.post('/v1/api/user/watchagain/list', protect, UserWatchAgainList);
router.post('/v1/api/user/add/watchagain', protect, WatchAgainValid, AddWatchAgain);

//playlsit routes
router.get('/v1/api/user/playlists/', protect, PlayListList);
router.get('/v1/api/user/playlists/:slug', protect, UserPlayListContent);
router.delete('/v1/api/delete/playlist/item/:playlist/:video', protect, DeleteItemsInPlayList);
router.post('/v1/api/create/playlist', protect, PlaylistValidation, CreatePlayList);
router.post('/v1/api/add/playlist/item', protect, PlaylistItemValid, AddItemsInPlayList);

//favorites routes
router.get('/v1/api/favorite/item/list', protect, UserFavoriteItems);
router.delete('/v1/api/delete/favorite/:id', protect, DeleteFavorite);
router.post('/v1/api/add/favorite', protect, FavoriteValidation, AddFavorite);

//search app items
router.get('/v1/api/search', AppSearch);
router.get('/v1/api/search/content', SearchContent);
router.get('/v1/api/author/info/:slug', SingleAuthor);
router.get('/v1/api/videos/sorting/:text', VideosSorting);
router.get('/v1/api/author/content/:author', AuthorContent);
router.get('/v1/api/expert/list', ExpertAuthorList);
router.get('/v1/api/subscribed/items', protect, SubscribedItems);


//articles api
router.get('/v1/api/articles', ArticlesList);
router.get('/v1/api/articles/:slug', SingleArticle);
// router.get('/v1/api/home/articles', GuestHomePageArticles);

//watch critiques items
router.get('/v1/api/watch/critiques/:id', WatchCritiqueItems);
router.get('/v1/api/quaran/research/:id', VideoQuaranResearch);

// guest home page 
router.get('/v1/api/guest/latest/item', GuesHomePageItem);

// quaran research
router.post('/v1/api/quaran/english/research', QuaranResearch);
router.post('/v1/api/quaran/arabic/research', QuaranSearchArabic);
router.get('/v1/api/home/video/content', GuestHomeVideosList);

module.exports = router;