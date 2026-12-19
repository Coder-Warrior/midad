
import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";

import {
    Send,
    ImagePlus,
    ArrowRight,
    X
} from "lucide-react";

import { v4 as uuidv4 } from 'uuid';
import Loading from "../reusable_components/loading";
import "../../styles/chatting_styles/chatting.css";
import { supabase } from "../../supabaseClient";

export default function Chatting() {

    const { id } = useParams();
    const { user_id, onlineUsers = [] } = useOutletContext();
    const navigate = useNavigate();

    const [message, setMessage] = useState("");
    const [selectedImages, setSelectedImages] = useState([]);
    const [previewImage, setPreviewImage] = useState(null);

    const [conversationId, setConversationId] = useState(null);
    const [otherUser, setOtherUser] = useState(null);

    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);

    const messagesEndRef = useRef(null);

    // ID خاص بجلسة المحادثة الحالية
    const chatSessionId = useRef(uuidv4());
    // تحديد حالة المستخدم الآخر
    const isOtherUserOnline = onlineUsers.some(user =>
                                user.is_online === true &&
                                (Date.now() - new Date(user.last_seen_at).getTime()) < 30000 &&
                                user.user_id === id
                            );


    // النزول تلقائياً لآخر رسالة
    useEffect(() => {

        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });

    }, [messages]);


    // تحويل مسارات الصور إلى روابط قابلة للعرض
    const addImageUrls = async (item) => {

        const imageUrls = [];

        for (const image of item.attachments || []) {

            if (!image.path) {
                continue;
            }

            const { data, error } = await supabase.storage
                .from("chat-images")
                .createSignedUrl(image.path, 3600);

            if (error) {
                console.error("Create signed URL error:", error.message);
                continue;
            }

            if (data?.signedUrl) {
                imageUrls.push(data.signedUrl);
            }

        }

        return {
            ...item,
            imageUrls: imageUrls
        };

    };


    // جلب الرسائل القديمة
    const getMessages = async (conversation) => {

        const { data, error } = await supabase
            .from("messages")
            .select("*")
            .eq("conversation_id", conversation)
            .order("created_at", { ascending: true });

        if (error) {
            console.error(error.message);
            return;
        }

        const messagesWithImages = [];

        for (const item of data) {

            const messageWithImages = await addImageUrls(item);

            messagesWithImages.push(messageWithImages);

        }

        // دمج الرسائل القديمة مع الرسائل التي وصلت أثناء التحميل
        setMessages((currentMessages) => {

            const allMessages = [
                ...messagesWithImages,
                ...currentMessages
            ];

            // منع تكرار الرسائل
            const uniqueMessages = allMessages.filter((item, index, array) => {

                return array.findIndex(
                    (message) => message.id === item.id
                ) === index;

            });

            // ترتيب الرسائل حسب وقت إرسالها
            return uniqueMessages.sort((a, b) => {
                return new Date(a.created_at) - new Date(b.created_at);
            });

        });

    };


    // جلب بيانات الشخص الآخر وإنشاء المحادثة
    useEffect(() => {

        const getChatData = async () => {

            setLoading(true);
            setConversationId(null);
            setMessages([]);
            setOtherUser(null);

            // جلب بيانات الشخص الآخر
            const { data: userData, error: userError } = await supabase
                .from("profiles")
                .select("id, username, avatar_url")
                .eq("id", id)
                .single();

            if (userError) {
                console.error(userError.message);
                setLoading(false);
                return;
            }

            setOtherUser(userData);

            // جلب أو إنشاء المحادثة
            const { data: conversation, error: conversationError } =
                await supabase.rpc(
                    "get_or_create_conversation",
                    {
                        p_other_user_id: id
                    }
                );

            if (conversationError) {
                console.error(conversationError.message);
                setLoading(false);
                return;
            }

            setConversationId(conversation);

        };

        if (id) {
            getChatData();
        }

    }, [id]);


    // تسجيل جلسة المستخدم داخل المحادثة
    useEffect(() => {

        if (!conversationId || !user_id) {
            return;
        }

        const sessionId = chatSessionId.current;

        let interval;

        // تسجيل الجلسة عند فتح المحادثة
        const startSession = async () => {

            const { error } = await supabase
                .from("active_chat_sessions")
                .upsert({
                    session_id: sessionId,
                    user_id: user_id,
                    conversation_id: conversationId,
                    last_seen_at: new Date().toISOString()
                });

            if (error) {
                console.error("Start chat session error:", error.message);
                return;
            }

            // تحديث آخر ظهور كل 15 ثانية
            interval = setInterval(async () => {

                const { error } = await supabase
                    .from("active_chat_sessions")
                    .update({
                        last_seen_at: new Date().toISOString()
                    })
                    .eq("session_id", sessionId)
                    .eq("user_id", user_id);

                if (error) {
                    console.error("Update chat session error:", error.message);
                }

            }, 15000);

        };

        startSession();

        // حذف الجلسة عند مغادرة المحادثة
        return () => {

            clearInterval(interval);

            const deleteSession = async () => {

                const { error } = await supabase
                    .from("active_chat_sessions")
                    .delete()
                    .eq("session_id", sessionId)
                    .eq("user_id", user_id);

                if (error) {
                    console.error("Delete session error:", error.message);
                }

            };

            deleteSession();

        };

    }, [conversationId, user_id]);


    // Realtime: استقبال الرسائل الجديدة
    useEffect(() => {

        if (!conversationId) {
            return;
        }

        const channel = supabase
            .channel(`chat-${conversationId}`)
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "messages",
                    filter: `conversation_id=eq.${conversationId}`
                },
                async (payload) => {

                    const newMessage = payload.new;

                    // تجهيز الصور إن وجدت
                    const messageWithImages = await addImageUrls(newMessage);

                    // إضافتها إلى الصفحة
                    setMessages((currentMessages) => {

                        const alreadyExists = currentMessages.some(
                            (item) => item.id === newMessage.id
                        );

                        if (alreadyExists) {
                            return currentMessages;
                        }

                        return [
                            ...currentMessages,
                            messageWithImages
                        ];

                    });

                }
            )
            .subscribe(async (status) => {

                // بعد نجاح الاتصال نجيب الرسائل القديمة
                if (status === "SUBSCRIBED") {

                    await getMessages(conversationId);

                    setLoading(false);

                }

                if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {

                    console.error("Realtime connection failed:", status);

                    setLoading(false);

                }

            });

        return () => {

            supabase.removeChannel(channel);

        };

    }, [conversationId]);


    // اختيار الصور
    const handleImageChange = (e) => {

        const files = Array.from(e.target.files);

        const newImages = files
            .filter((file) => {

                return file.type.startsWith("image/") &&
                    file.size <= 10 * 1024 * 1024;

        })
        .map((file, index) => ({

                id: Date.now() + index,
                file: file,
                url: URL.createObjectURL(file)

            }));

        setSelectedImages((currentImages) => [

            ...currentImages,
            ...newImages

        ]);

        e.target.value = "";

    };


    // حذف صورة من المعاينة
    const removeSelectedImage = (imageId) => {

        const image = selectedImages.find(
            (item) => item.id === imageId
        );

        if (image) {
            URL.revokeObjectURL(image.url);
        }

        setSelectedImages((currentImages) =>

            currentImages.filter((item) => item.id !== imageId)

        );

    };


    // تنظيف الصور المؤقتة عند مغادرة الصفحة
    useEffect(() => {

        return () => {

            selectedImages.forEach((image) => {
                URL.revokeObjectURL(image.url);
            });

        };

    }, [selectedImages]);


    // إرسال الرسالة
    const sendMessage = async (e) => {

        e.preventDefault();

        if (
            (!message.trim() && selectedImages.length === 0) ||
            !conversationId ||
            sending
        ) {
            return;
        }

        setSending(true);

        const uploadedPaths = [];

        try {

            // رفع الصور إلى Supabase Storage
            for (let i = 0; i < selectedImages.length; i++) {

                const image = selectedImages[i];

                const fileName =
                    `${Date.now()}-${i}-${image.file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

                const filePath = `${conversationId}/${user_id}/${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from("chat-images")
                    .upload(filePath, image.file);

                if (uploadError) {
                    throw uploadError;
                }

                uploadedPaths.push(filePath);

            }


            // تجهيز بيانات الصور
            const attachments = uploadedPaths.map((path) => ({

                path: path

            }));


            // إضافة الرسالة إلى قاعدة البيانات
            const { data, error } = await supabase
                .from("messages")
                .insert({

                    conversation_id: conversationId,
                    sender_id: user_id,
                    content: message.trim(),
                    attachments: attachments

                })
                .select()
                .single();

            if (error) {
                throw error;
            }


            // إنشاء روابط عرض الصور
            const messageWithImages = await addImageUrls(data);

            // إضافتها محلياً إذا لم يضفها Realtime بالفعل
            setMessages((currentMessages) => {

                const alreadyExists = currentMessages.some(
                    (item) => item.id === data.id
                );

                if (alreadyExists) {
                    return currentMessages;
                }

                return [
                    ...currentMessages,
                    messageWithImages
                ];

            });


            // مسح الصور المختارة
            selectedImages.forEach((image) => {

                URL.revokeObjectURL(image.url);

            });

            setSelectedImages([]);
            setMessage("");

        } catch (error) {

            console.error("Send message error:", error.message);

            // حذف الصور التي تم رفعها إذا فشل إرسال الرسالة
            if (uploadedPaths.length > 0) {

                await supabase.storage
                    .from("chat-images")
                    .remove(uploadedPaths);

            }

        } finally {

            setSending(false);

        }

    };


    // إظهار شاشة التحميل
    if (loading) {
        return <Loading />;
    }


    return (

        <div className="chatting-page" dir="rtl">

            {/* Chat Header */}

            <header className="chatting-header">

                <div className="chatting-header-user">

                    <button
                        className="chatting-back-button"
                        onClick={() => navigate("/chatting-guide")}
                    >
                        <ArrowRight size={21} />
                    </button>

                    <button
                        className="user-avatar-button"
                        style={{
                            display: "flex",
                            gap: "10px",
                            alignItems: "center",
                            cursor: "pointer"
                        }}
                        onClick={() => navigate(`/user-profile/${id}`)}
                    >

                        <div className="chatting-user-avatar">

                            <img
                                src={otherUser?.avatar_url || "/default-avatar.png"}
                                alt={otherUser?.username || "User"}
                            />

                            <span
                                className={`chatting-status-dot ${
                                    isOtherUserOnline ? "online" : "offline"
                                }`}
                            ></span>

                        </div>

                        <div className="chatting-user-info">

                            <h3>
                                {otherUser?.username}
                            </h3>

                            <span>
                                {isOtherUserOnline
                                    ? "متصل الآن"
                                    : "غير متصل"}
                            </span>

                        </div>

                    </button>

                </div>

            </header>


            {/* Chat Body */}

            <main className="chatting-body">

                {messages.length === 0 && (

                    <div className="chatting-user-start">

                        <img
                            src={otherUser?.avatar_url || "/default-avatar.png"}
                            alt={otherUser?.username}
                        />

                        <h3>{otherUser?.username}</h3>

                        <p>ابدأ محادثتك معه على مداد!</p>

                    </div>

                )}


                <div className="chatting-messages">

                    {messages.map((item) => (

                        <div
                            key={item.id}
                            className={`chatting-message ${
                                item.sender_id === user_id
                                    ? "my-message"
                                    : "other-message"
                            }`}
                        >

                            {item.sender_id !== user_id && (

                                <img
                                    className="chatting-message-avatar"
                                    src={otherUser?.avatar_url || "/default-avatar.png"}
                                    alt={otherUser?.username}
                                />

                            )}


                            <div className="chatting-message-content">

                                {/* Message Images */}

                                {item.imageUrls?.length > 0 && (

                                    <div className="chatting-message-images">

                                        {item.imageUrls.map((url, index) => (

                                            <img
                                                key={index}
                                                src={url}
                                                alt="Chat attachment"
                                                onClick={() => setPreviewImage(url)}
                                            />

                                        ))}

                                    </div>

                                )}


                                {/* Message Text */}

                                {item.content && (
                                    <p>{item.content}</p>
                                )}


                                {/* Message Time */}

                                <span className="chatting-message-time">

                                    {new Date(item.created_at).toLocaleTimeString(
                                        "ar-EG",
                                        {
                                            hour: "2-digit",
                                            minute: "2-digit"
                                        }
                                    )}

                                </span>

                            </div>

                        </div>

                    ))}

                    <div ref={messagesEndRef}></div>

                </div>

            </main>


            {/* Message Input */}

            <footer className="chatting-footer">

                {/* Selected Images Preview */}

                {selectedImages.length > 0 && (

                    <div className="chatting-images-preview">

                        {selectedImages.map((image) => (

                            <div
                                className="chatting-preview-item"
                                key={image.id}
                            >

                                <img
                                    src={image.url}
                                    alt="Preview"
                                    onClick={() => setPreviewImage(image.url)}
                                />

                                <button
                                    type="button"
                                    onClick={() => removeSelectedImage(image.id)}
                                >
                                    <X size={15} />
                                </button>

                            </div>

                        ))}

                    </div>

                )}


                <form
                    className="chatting-input-container"
                    onSubmit={sendMessage}
                >

                    <label
                        className="chatting-image-button"
                        title="إضافة صورة"
                    >

                        <ImagePlus size={23} />

                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            multiple
                            hidden
                            onChange={handleImageChange}
                        />

                    </label>


                    <input
                        type="text"
                        placeholder="اكتب رسالتك هنا..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                    />


                    <button
                        type="submit"
                        className="chatting-send-button"
                        disabled={
                            (!message.trim() && selectedImages.length === 0) ||
                            sending
                        }
                    >

                        <Send size={19} />

                    </button>

                </form>

            </footer>


            {/* Image Viewer */}

            {previewImage && (

                <div
                    className="chatting-image-viewer"
                    onClick={() => setPreviewImage(null)}
                >

                    <button
                        className="chatting-image-viewer-close"
                        onClick={() => setPreviewImage(null)}
                    >
                        <X size={25} />
                    </button>

                    <img
                        src={previewImage}
                        alt="Full size preview"
                        onClick={(e) => e.stopPropagation()}
                    />

                </div>

            )}

        </div>

    );

}
