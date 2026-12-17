
import React, { useState, useEffect, useRef } from 'react';

import {
    Bell,
    Settings,
    Menu,
    X,
    ChevronLeft,
    UserRound,
    MessageCircle,
    Newspaper,
    LogOut,
    LayoutDashboard,
    Plus,
    Heart,
    MessageSquare,
    Reply,
    Star,
    Trophy,
    UserPlus,
    CpuAi,
    Users
} from 'lucide-react';

import { supabase } from '../../supabaseClient';

import {
    Link,
    useNavigate,
    useOutletContext
} from 'react-router-dom';

import { useNotifications } from '../../hooks/useNotifications';
import '../../styles/header.css'

import midadLogo from '../../imgs/midad_secondry_logo.png';


const navigationItems = [
    { title: 'الرئيسية', description: 'لوحة التحكم الخاصة بك', icon: LayoutDashboard, path: '/' },
    { title: 'أقوى المؤثرين في مداد', description: 'الاشخاص الاكثرافادة للمجتمع على منصة مداد', icon: Trophy, path: '/top-contributors' },
    { title: 'المجتمع', description: 'ابحث عن الاشخاص المؤثرين في مداد!', icon: Users, path: '/community-users' },
    { title: 'الرسائل', description: 'محادثاتك ورسائلك', icon: MessageCircle, path: '/chatting-guide' },
    { title: 'المنشورات', description: 'استكشف المقالات والفيديوهات العلمية', icon: Newspaper, path: '/posts-guide' },
    { title: 'الفيديوهات والمنشورات التي افادتك', description: 'المحتوى الذي افادك', icon: Star, path: '/favorites-guide' },
    { title: 'شارك منشورك', description: 'أفكارك التي شاركتها', icon: Plus, path: '/upload-guide' },
    { title: 'تحدث مع midad ai', description: 'نموذح ذكاء اصطناعي يساعدك في دراستك', icon: CpuAi, path: '/midad-ai' }
];


// Logout
const handleLogOut = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error('Error in SigningOut:', error.message);
    }
};


// Navigation Menu
function NavigationMenu({ onClose }) {
    return (
        <div className="header-menu-panel">

            <div className="menu-panel-heading">
                <div>
                    <span className="menu-eyebrow">EXPLORE MIDAD</span>
                    <h3>استكشف مداد</h3>
                </div>

                <span className="menu-items-count">
                    {navigationItems.length} أقسام
                </span>
            </div>

            <div className="menu-items">

                {navigationItems.map(({ title, description, icon: Icon, path }, index) => (
                    <Link
                        to={path}
                        key={path}
                        className="menu-item"
                        style={{ '--item-index': index }}
                        onClick={onClose}
                    >
                        <span className="menu-item-icon">
                            <Icon size={20} />
                        </span>

                        <span className="menu-item-content">
                            <strong>{title}</strong>
                            <small>{description}</small>
                        </span>

                        <ChevronLeft size={17} className="menu-item-arrow" />
                    </Link>
                ))}

            </div>

            <div className="menu-panel-footer">
                <span className="menu-footer-dot" />
                <span>مداد · مساحة للمعرفة والإبداع</span>
            </div>

        </div>
    );
}


// User Menu
function UserMenu({ username, email, onClose }) {
    const navigate = useNavigate();

    const { user_id } = useOutletContext();

    return (
        <div className="header-menu-panel user-menu-panel">

            <div className="menu-panel-heading">
                <div>
                    <span className="menu-eyebrow">YOUR ACCOUNT</span>
                    <h3>حسابك</h3>
                </div>
            </div>

            <div className="user-menu-info">
                <strong>{username || 'مستخدم مداد'}</strong>
                <span>{email}</span>
            </div>

            <button
                className="menu-item"
                onClick={() => {
                    navigate('/profile');
                    onClose();
                }}
            >
                <span className="menu-item-icon">
                    <UserRound size={19} />
                </span>

                <span className="menu-item-content">
                    <strong>الملف الشخصي</strong>
                    <small>عرض وإدارة ملفك الشخصي</small>
                </span>

                <ChevronLeft size={17} className="menu-item-arrow" />
            </button>

            <button
                className="menu-item"
                onClick={() => {
                    navigate(`/user-profile/${user_id}`);
                    onClose();
                }}
            >
                <span className="menu-item-icon">
                    <UserRound size={19} />
                </span>

                <span className="menu-item-content">
                    <strong>عرض معلومات ملفك الشخصي</strong>
                    <small>شاهد فيديوهاتك ومتابعينك</small>
                </span>

                <ChevronLeft size={17} className="menu-item-arrow" />
            </button>

            <button className="menu-item" onClick={onClose}>
                <span className="menu-item-icon">
                    <Settings size={19} />
                </span>

                <span className="menu-item-content">
                    <strong>إعدادات الحساب</strong>
                    <small>إدارة تفضيلاتك</small>
                </span>

                <ChevronLeft size={17} className="menu-item-arrow" />
            </button>

            <button className="menu-item" onClick={() => {
                onClose();
                navigate('/my-uploads-management-guide');
            }}>
                <span className="menu-item-icon">
                    <Settings size={19} />
                </span>

                <span className="menu-item-content">
                    <strong>ادارة منشوراتك</strong>
                    <small>امسح او عدل ما قمت بمشاركته</small>
                </span>

                <ChevronLeft size={17} className="menu-item-arrow" />
            </button>

            <div className="menu-panel-divider" />

            <button className="menu-item logout-item" onClick={handleLogOut}>
                <span className="menu-item-icon">
                    <LogOut size={19} />
                </span>

                <span className="menu-item-content">
                    <strong>تسجيل الخروج</strong>
                    <small>الخروج من حسابك</small>
                </span>
            </button>

        </div>
    );
}


// Notification Text
function getNotificationContent(notification) {
    const username = notification.actor?.username || 'مستخدم';

    const messages = {
        post_like: {
            icon: Heart,
            text: 'أعجب بمنشورك'
        },

        post_comment: {
            icon: MessageSquare,
            text: 'علّق على منشورك'
        },

        comment_reply: {
            icon: Reply,
            text: 'رد على تعليقك'
        },

        video_like: {
            icon: Heart,
            text: 'أعجب بالفيديو الخاص بك'
        },

        video_comment: {
            icon: MessageSquare,
            text: 'علّق على الفيديو الخاص بك'
        },

        video_comment_reply: {
            icon: Reply,
            text: 'رد على تعليقك على الفيديو'
        },

        follow: {
            icon: UserPlus,
            text: 'هذا المستخدم قام بمتابعتك'
        },

        privateMsg: {
            icon: MessageCircle,
            text: username + ' ' + 'ارسل لك رسالة'
        }
    };

    const message = messages[notification.type];

    return {
        username,
        text: message?.text || 'قام بنشاط جديد',
        Icon: message?.icon || Bell,
        type: notification.type
    };
}


function formatNotificationTime(date) {
    const notificationDate = new Date(date);
    const now = new Date();

    const diff = Math.max(0, now - notificationDate);

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'الآن';
    if (minutes < 60) return `منذ ${minutes} دقيقة`;
    if (hours < 24) return `منذ ${hours} ساعة`;
    if (days < 7) return `منذ ${days} يوم`;

    return notificationDate.toLocaleDateString('ar-EG');
}


// Notifications Menu
function NotificationsMenu({
    notifications,
    unreadCount,
    loading,
    onMarkAsRead,
    onMarkAllRead,
    onNotificationClick
}) {

    return (
        <div className="header-menu-panel notifications-panel">

            <div className="menu-panel-heading">

                <div>
                    <span className="menu-eyebrow">
                        STAY UPDATED
                    </span>

                    <h3>الإشعارات</h3>
                </div>

                <span className="menu-items-count">
                    {unreadCount} جديدة
                </span>

            </div>


            {loading ? (

                <div className="notifications-empty">
                    <span>جاري تحميل الإشعارات...</span>
                </div>

            ) : notifications.length > 0 ? (

                <>

                    {unreadCount > 0 && (
                        <button
                            className="mark-all-notifications"
                            onClick={onMarkAllRead}
                        >
                            تحديد الكل كمقروء
                        </button>
                    )}


                    <div className="notifications-list">

                        {notifications.map(notification => {

                            const {
                                username,
                                text,
                                Icon
                            } = getNotificationContent(notification);

                            return (

                                <button
                                    key={notification.id}
                                    type="button"
                                    className={`notification-item ${
                                        !notification.is_read ? 'unread' : ''
                                    }`}
                                    onClick={() => {
                                        onNotificationClick(notification);
                                    }}
                                >

                                    <div className="notification-avatar">

                                        {notification.actor?.avatar_url ? (

                                            <img
                                                src={notification.actor.avatar_url}
                                                alt={username}
                                            />

                                        ) : (

                                            <span>
                                                {username.charAt(0).toUpperCase()}
                                            </span>

                                        )}

                                    </div>


                                    <div className="notification-content">

                                        <p>
                                            <strong>{username}</strong>
                                            {' '}
                                            {text}
                                        </p>

                                        <span className="notification-time">
                                            {formatNotificationTime(notification.created_at)}
                                        </span>

                                    </div>


                                    <div className="notification-type-icon">
                                        <Icon size={17} />
                                    </div>


                                    {!notification.is_read && (
                                        <span className="notification-unread-dot" />
                                    )}

                                </button>

                            );

                        })}

                    </div>

                </>

            ) : (

                <div className="notifications-empty">

                    <div className="empty-notification-icon">
                        <Bell size={25} />
                    </div>

                    <strong>أنت على اطلاع!</strong>

                    <span>
                        لا توجد إشعارات جديدة حاليًا.
                    </span>

                </div>

            )}

        </div>
    );
}


// Main Header
export default function Header({
    user_id,
    username,
    email,
    avatar_url
}) {

    const [activeMenu, setActiveMenu] = useState(null);

    const headerRef = useRef(null);

    const navigate = useNavigate();

    // Notifications Hook
    const {
        notifications,
        unreadCount,
        loading,
        markAsRead,
        markAllAsRead
    } = useNotifications(user_id);


    const toggleMenu = (menu) => {
        setActiveMenu(current =>
            current === menu ? null : menu
        );
    };


    // Close menus when clicking outside
    useEffect(() => {

        const handleOutsideClick = (event) => {

            if (
                headerRef.current &&
                !headerRef.current.contains(event.target)
            ) {
                setActiveMenu(null);
            }

        };


        const handleEscape = (event) => {

            if (event.key === 'Escape') {
                setActiveMenu(null);
            }

        };


        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('keydown', handleEscape);


        return () => {

            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('keydown', handleEscape);

        };

    }, []);


    // Handle notification click
    const handleNotificationClick = async (notification) => {

        if (!notification.is_read) {
            await markAsRead(notification.id);
        }

        setActiveMenu(null);

        if (notification.type.startsWith('video')) {
          navigate(`long-videos/${ notification.entity_id }`)
        } else if (notification.type.startsWith('post') || notification.type === 'comment_reply') {
          navigate(`posts/${ notification.entity_id }`)
        } else if (notification.type === "follow") {
          navigate(`user-profile/${ notification.actor_id }`)
        } else if (notification.type === "privateMsg") {
            navigate(`chatting/${ notification.actor_id }`)
        }

      };


    return (

        <header
            className="main-page-header"
            dir="rtl"
            ref={headerRef}
        >

            {/* BRAND */}

            <Link to="/" className="header-brand">
                <img src={midadLogo} alt="Midad" />
            </Link>


            {/* HEADER ACTIONS */}

            <div className="header-actions">


                {/* NAVIGATION BUTTON */}

                <button
                    className={`header-icon-button ${
                        activeMenu === 'navigation' ? 'selected' : ''
                    }`}
                    onClick={() => toggleMenu('navigation')}
                    aria-label="أقسام الموقع"
                    aria-expanded={activeMenu === 'navigation'}
                >

                    {activeMenu === 'navigation'
                        ? <X size={21} />
                        : <Menu size={21} />
                    }

                </button>



                {/* NOTIFICATIONS BUTTON */}

                <button
                    className={`header-icon-button ${
                        activeMenu === 'notifications' ? 'selected' : ''
                    }`}
                    onClick={() => toggleMenu('notifications')}
                    aria-label="الإشعارات"
                    aria-expanded={activeMenu === 'notifications'}
                >

                    <Bell size={20} />

                    {unreadCount > 0 && (
                        <span className="notification-indicator">
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                    )}

                </button>

                <div className="header-separator" />


                {/* USER PROFILE */}

                <button
                    className={`header-user ${
                        activeMenu === 'user' ? 'selected' : ''
                    }`}
                    onClick={() => toggleMenu('user')}
                    aria-label="قائمة المستخدم"
                    aria-expanded={activeMenu === 'user'}
                >

                    <div className="header-user-info">

                        <span className="header-username">
                            {username || 'مستخدم مداد'}
                        </span>

                        <span className="header-user-email">
                            {email}
                        </span>

                    </div>


                    <div className="header-avatar">

                        {avatar_url ? (

                            <img
                                src={avatar_url}
                                alt={username || 'User'}
                            />

                        ) : (

                            <span>
                                {username?.charAt(0)?.toUpperCase() || 'م'}
                            </span>

                        )}

                    </div>

                </button>



                {/* MENUS */}


                {activeMenu === 'navigation' && (

                    <NavigationMenu
                        onClose={() => setActiveMenu(null)}
                    />

                )}


                {activeMenu === 'user' && (

                    <UserMenu
                        username={username}
                        email={email}
                        onClose={() => setActiveMenu(null)}
                    />

                )}


                {activeMenu === 'notifications' && (

                    <NotificationsMenu
                        notifications={notifications}
                        unreadCount={unreadCount}
                        loading={loading}
                        onMarkAsRead={markAsRead}
                        onMarkAllRead={markAllAsRead}
                        onNotificationClick={handleNotificationClick}
                    />

                )}


                {activeMenu === 'settings' && (

                    <div className="header-menu-panel settings-panel">

                        <div className="menu-panel-heading">

                            <div>
                                <span className="menu-eyebrow">
                                    PREFERENCES
                                </span>

                                <h3>الإعدادات</h3>
                            </div>

                        </div>

                        <p>
                            يمكنك إدارة إعدادات حسابك وتفضيلاتك من هنا.
                        </p>

                    </div>

                )}

            </div>

        </header>

    );
}
