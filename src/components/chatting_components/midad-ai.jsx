
import { useState, useEffect, useRef } from "react";

import {
    Send,
    Bot,
    User,
    Trash2,
    Sparkles,
    MessageCircle,
    AlertCircle,
    ImagePlus,
    X
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

import "katex/dist/katex.min.css";

import { supabase } from "../../supabaseClient";

import "../../styles/chatting_styles/midad-ai.css";

export default function MidadAi() {

    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const messagesEndRef = useRef(null);
    const imageInputRef = useRef(null);

    // Scroll to the latest message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages, loading]);

    // Convert image to Base64
    const readImage = (file) => {

        return new Promise((resolve, reject) => {

            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);

            reader.readAsDataURL(file);

        });
    };

    // Select images
    const handleImagesChange = async (e) => {

        const selectedFiles = Array.from(e.target.files || []);

        if (!selectedFiles.length) return;

        const remainingSlots = 3 - images.length;
        const validImages = [];

        for (const file of selectedFiles) {

            if (!file.type.startsWith("image/")) {
                setError("يرجى اختيار ملفات صور فقط.");
                continue;
            }

            if (file.size > 5 * 1024 * 1024) {
                setError("حجم الصورة يجب ألا يتجاوز 5MB.");
                continue;
            }

            if (validImages.length >= remainingSlots) {
                setError("يمكنك إرسال 3 صور كحد أقصى في الرسالة الواحدة.");
                break;
            }

            try {

                const preview = await readImage(file);

                validImages.push({
                    file,
                    preview
                });

            } catch (err) {

                console.error(err);
                setError("حدث خطأ أثناء قراءة إحدى الصور.");

            }
        }

        setImages(prev => [...prev, ...validImages]);

        e.target.value = "";
    };

    // Remove selected image
    const handleRemoveImage = (imageIndex) => {

        setImages(prev =>
            prev.filter((image, index) => index !== imageIndex)
        );
    };

    // Send message to Midad AI
    const handleSendMessage = async () => {

        const userMessage = input.trim();

        if ((!userMessage && images.length === 0) || loading) return;

        // Create the new user message
        const newMessage = {
            role: "user",
            content: userMessage,
            images: images.map(image => image.preview)
        };

        // Add message to conversation
        const updatedMessages = [...messages, newMessage];

        setMessages(updatedMessages);

        setInput("");
        setImages([]);
        setLoading(true);
        setError("");

        // Prepare messages for Groq
        const apiMessages = updatedMessages.map(message => {

            // Messages without images
            if (message.images.length === 0) {
                return {
                    role: message.role,
                    content: message.content
                };
            }

            // Messages with images
            const content = [];

            if (message.content) {
                content.push({
                    type: "text",
                    text: message.content
                });
            }

            message.images.forEach(image => {

                content.push({
                    type: "image_url",
                    image_url: {
                        url: image
                    }
                });

            });

            return {
                role: message.role,
                content
            };
        });

        // Send conversation to Supabase
        const { data, error } = await supabase.functions.invoke(
            "midad-ai",
            {
                body: {
                    messages: apiMessages
                }
            }
        );

        if (error) {

            console.error(error);

            setError("حدث خطأ أثناء التواصل مع مساعد مداد. حاول مرة أخرى.");

            setLoading(false);

            return;
        }

        if (!data?.reply) {

            setError("لم نتمكن من الحصول على إجابة. حاول مرة أخرى.");

            setLoading(false);

            return;
        }

        // Add AI response
        setMessages(prev => [
            ...prev,
            {
                role: "assistant",
                content: data.reply,
                images: []
            }
        ]);

        setLoading(false);
    };

    // Handle Enter key
    const handleKeyDown = (e) => {

        if (e.key === "Enter" && !e.shiftKey) {

            e.preventDefault();

            handleSendMessage();
        }
    };

    // Clear conversation
    const handleClearChat = () => {

        if (loading) return;

        setMessages([]);
        setImages([]);
        setInput("");
        setError("");
    };

    return (
        <div className="midad-ai-page">

            {/* Header */}
            <div className="midad-ai-header">

                <div className="midad-ai-header-info">

                    <div className="midad-ai-logo">
                        <Bot size={27} />
                    </div>

                    <div>
                        <h2>Midad AI</h2>
                        <p>مساعدك التعليمي الذكي</p>
                    </div>

                </div>

                <button
                    className="midad-ai-clear-btn"
                    onClick={handleClearChat}
                    disabled={messages.length === 0 && images.length === 0}
                    title="محادثة جديدة"
                >
                    <Trash2 size={18} />
                    <span>محادثة جديدة</span>
                </button>

            </div>

            {/* Chat Area */}
            <div className="midad-ai-chat">

                {/* Welcome Message */}
                {messages.length === 0 && (

                    <div className="midad-ai-welcome">

                        <div className="midad-ai-welcome-icon">
                            <Sparkles size={34} />
                        </div>

                        <h2>أهلاً بيك في مساعد مداد!</h2>

                        <p>
                            عندك سؤال أو محتاج تفهم حاجة؟
                            أنا هنا عشان أساعدك تتعلم وتوصل للإجابة بنفسك.
                        </p>

                        <div className="midad-ai-suggestions">

                            <div className="midad-ai-suggestion">
                                <MessageCircle size={19} />
                                <span>اشرحلي مفهوم مش فاهمه</span>
                            </div>

                            <div className="midad-ai-suggestion">
                                <Sparkles size={19} />
                                <span>ساعدني أحل مسألة</span>
                            </div>

                            <div className="midad-ai-suggestion">
                                <ImagePlus size={19} />
                                <span>حلل صورة لمسألة</span>
                            </div>

                        </div>

                    </div>

                )}

                {/* Messages */}
                {messages.map((message, index) => (

                    <div
                        className={`midad-ai-message ${message.role}`}
                        key={index}
                    >

                        <div className="midad-ai-message-avatar">

                            {message.role === "assistant"
                                ? <Bot size={20} />
                                : <User size={20} />
                            }

                        </div>

                        <div className="midad-ai-message-content">

                            <span className="midad-ai-message-name">
                                {message.role === "assistant"
                                    ? "مساعد مداد"
                                    : "أنت"
                                }
                            </span>

                            <div className="midad-ai-message-text">

                                {/* Render Markdown and LaTeX */}
                                {message.content && (
                                    <ReactMarkdown
                                        remarkPlugins={[remarkGfm, remarkMath]}
                                        rehypePlugins={[rehypeKatex]}
                                    >
                                        {message.content}
                                    </ReactMarkdown>
                                )}

                                {/* Message Images */}
                                {message.images?.length > 0 && (

                                    <div className="midad-ai-sent-images">

                                        {message.images.map((image, imageIndex) => (

                                            <img
                                                key={imageIndex}
                                                src={image}
                                                alt={`صورة ${imageIndex + 1}`}
                                            />

                                        ))}

                                    </div>

                                )}

                            </div>

                        </div>

                    </div>

                ))}

                {/* Loading */}
                {loading && (

                    <div className="midad-ai-message assistant">

                        <div className="midad-ai-message-avatar">
                            <Bot size={20} />
                        </div>

                        <div className="midad-ai-message-content">

                            <span className="midad-ai-message-name">
                                مساعد مداد
                            </span>

                            <div className="midad-ai-loading">
                                <span></span>
                                <span></span>
                                <span></span>
                            </div>

                        </div>

                    </div>

                )}

                {/* Error */}
                {error && (

                    <div className="midad-ai-error">
                        <AlertCircle size={18} />
                        <span>{error}</span>
                    </div>

                )}

                <div ref={messagesEndRef}></div>

            </div>

            {/* Input Area */}
            <div className="midad-ai-input-area">

                {/* Selected Images */}
                {images.length > 0 && (

                    <div className="midad-ai-selected-images">

                        {images.map((image, index) => (

                            <div
                                className="midad-ai-selected-image"
                                key={index}
                            >

                                <img
                                    src={image.preview}
                                    alt="صورة مختارة"
                                />

                                <button
                                    type="button"
                                    onClick={() => handleRemoveImage(index)}
                                    title="إزالة الصورة"
                                >
                                    <X size={15} />
                                </button>

                            </div>

                        ))}

                    </div>

                )}

                <div className="midad-ai-input-box">

                    {/* Image Upload */}
                    <button
                        type="button"
                        className="midad-ai-image-btn"
                        onClick={() => imageInputRef.current?.click()}
                        disabled={loading || images.length >= 3}
                        title="إضافة صورة"
                    >
                        <ImagePlus size={21} />
                    </button>

                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        multiple
                        ref={imageInputRef}
                        onChange={handleImagesChange}
                        hidden
                    />

                    <textarea
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="اكتب سؤالك لمساعد مداد..."
                        rows="1"
                        disabled={loading}
                    />

                    <button
                        className="midad-ai-send-btn"
                        onClick={handleSendMessage}
                        disabled={(!input.trim() && images.length === 0) || loading}
                        title="إرسال الرسالة"
                    >
                        <Send size={20} />
                    </button>

                </div>

                <p className="midad-ai-disclaimer">
                    يمكنك إرسال حتى 3 صور في الرسالة الواحدة.
                    مساعد مداد قد يخطئ أحيانًا، راجع المعلومات المهمة دائمًا.
                </p>

            </div>

        </div>
    );
}
