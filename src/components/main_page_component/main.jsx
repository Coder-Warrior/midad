
import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import Header from './header'
import Community from "./community";
import Loading from "../reusable_components/loading";
/* =========================
   MAIN COMPONENT
========================= */

export default function MainComponent() {
  const {
    user_id,
    username,
    email,
    avatar_url
  } = useOutletContext();

 const [isLoading, setIsLoading] = useState(true);
 const [videos, setVideos] = useState([]);

 useEffect(() => {
  const fetchVideos = async () => {
        let { data, error } = await supabase.from('videos').select(`
  *,
  profiles!videos_user_id_fkey (
    id,
    username,
    avatar_url
  )
`).eq('video_type', 'long')
    if (error || !data) {
      console.error('error on geting videos', error.message);
      setIsLoading(false);
      return;
    }

    data = data.filter(video => video.profiles.id !== user_id)


    setVideos(data);
    setIsLoading(false);
  }
  fetchVideos();
 }, []);

  return isLoading  ? <Loading /> : <>
    <Header user_id = {user_id}
     username = {username}
     email = {email}
     avatar_url = {avatar_url}
      >
    </Header>
    <Community videos={videos}></Community>
    
  </>;
}
