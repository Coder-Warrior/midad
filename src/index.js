import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import SignUp from './components/sign_up';
import EmailVerification from './components/email_verification';
import Login from './components/login';
import ProtectedComponent from './components/protection';
import AccountCreationProtection from './components/account_creation_protection'
import EmailVerificationProtection from './components/email_verification_protection';
import NotFound from './components/not_found';
import EmailSearch from './components/email_search';
import PasswordReset from './components/password_reset';
import MainComponent from './components/main_page_component/main';
import ProfileCompletion from './components/profile_completion';
import Profile from './components/profile';
import UploadGuide from './components/upload-guide';
import LongVideoUpload from './components/long-video-upload';
import LongVideos from './components/long_videos';
import UploadingPost from './components/uploading_post';
import PostsGuide from './components/posts-guide';
import Posts from './components/posts';
import Videos from './components/videos';
import FavoritesGuide from './components/favorites-guide';
import FavoritePosts from './components/favorite-posts';
import FavoriteVideos from './components/favorite_videos';
import MyUploadsManagementGuide from './components/user-uploads-management-guide';
import MyPosts from './components/my-posts';
import MyVideos from './components/my-videos';
import UserProfile from "./components/user_profile";
import TopContributors from './components/top-contributors';
import ChattingGuide from './components/chatting-guide';
import Chatting from './components/chatting';
import CommunityUsers from './components/community-users';
import MidadAi from './components/midad-ai';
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