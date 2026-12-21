import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import SignUp from './components/auth_components/sign_up';
import EmailVerification from './components/auth_components/email_verification';
import Login from './components/auth_components/login';
import ProtectedComponent from './components/auth_components/protection';
import AccountCreationProtection from './components/auth_components/account_creation_protection'
import EmailVerificationProtection from './components/auth_components/email_verification_protection';
import NotFound from './components/reusable_components/not_found';
import EmailSearch from './components/auth_components/email_search';
import PasswordReset from './components/auth_components/password_reset';
import MainComponent from './components/main_page_component/main';
import ProfileCompletion from './components/auth_components/profile_completion';
import Profile from './components/editing_components/profile';
import UploadGuide from './components/uploading_components/upload-guide';
import LongVideoUpload from './components/uploading_components/long-video-upload';
import LongVideos from './components/info_components/long_videos';
import UploadingPost from './components/uploading_components/uploading_post';
import PostsGuide from './components/info_components/posts-guide';
import Posts from './components/info_components/posts';
import Videos from './components/info_components/videos';
import FavoritesGuide from './components/info_components/favorites-guide';
import FavoritePosts from './components/info_components/favorite-posts';
import FavoriteVideos from './components/info_components/favorite_videos';
import MyUploadsManagementGuide from './components/editing_components/user-uploads-management-guide';
import MyPosts from './components/editing_components/my-posts';
import MyVideos from './components/editing_components/my-videos';
import UserProfile from "./components/info_components/user_profile";
import TopContributors from './components/info_components/top-contributors';
import ChattingGuide from './components/chatting_components/chatting-guide';
import Chatting from './components/chatting_components/chatting';
import CommunityUsers from './components/info_components/community-users';
import MidadAi from './components/chatting_components/midad-ai';
import './styles/index.css';


const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
   <BrowserRouter>
     <Routes>
      <Route element={<ProtectedComponent/>}>
         <Route path="/" element={<MainComponent />} />      
         <Route path="/profile-completion" element={<ProfileCompletion />} />
         <Route path="/profile" element={<Profile />} />
         <Route path='/upload-guide' element={<UploadGuide />}/>
         <Route path="/upload-long-video" element={<LongVideoUpload />}/>
         <Route path="/long-videos/:videoId" element={<LongVideos />}/>
         <Route path="/uploading-post" element={<UploadingPost />} />
         <Route path="/posts-guide" element={<PostsGuide />} />
         <Route path="/posts/:postId" element={<Posts />} />
         <Route path="/videos" element={<Videos />} />
         <Route path="/favorites-guide" element={<FavoritesGuide />} />
         <Route path="/favorites/posts" element={<FavoritePosts />} />
         <Route path="/favorites/videos" element={<FavoriteVideos />} />
         <Route path="/my-uploads-management-guide" element={<MyUploadsManagementGuide />} />
         <Route path="/my-posts" element={<MyPosts />} />
         <Route path="/my-videos" element={<MyVideos />} />
         <Route path="/user-profile/:id" element={<UserProfile />} />
         <Route path="/top-contributors" element={<TopContributors />} />
         <Route path="/chatting-guide" element={<ChattingGuide />} />
         <Route path="/chatting/:id" element={<Chatting />} />
         <Route path="/community-users" element={<CommunityUsers />}></Route>
         <Route path="/midad-ai" element={<MidadAi />} />
      </Route>
       
      <Route element={<AccountCreationProtection />}>
         <Route path="/sign-up" element={<SignUp />} />
         <Route path="/login" element={<Login />} />
      </Route>

      <Route element={<EmailVerificationProtection />}>
       <Route path="/email-verification" element={<EmailVerification />} />      
      </Route>

     <Route path="/email-search" element={<EmailSearch />} />
     <Route path="/password-reset" element={<PasswordReset />} />
     <Route path="*" element={<NotFound />} />

     </Routes>
   </BrowserRouter>
);