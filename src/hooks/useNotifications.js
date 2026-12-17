import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../supabaseClient';

export function useNotifications(userId) {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);

    const seenIds = useRef(new Set());

    // Fetch unread count from database
    const fetchUnreadCount = useCallback(async () => {
        if (!userId) return;

        const { count, error } = await supabase
            .from('notifications')
            .select('id', {
                count: 'exact',
                head: true
            })
            .eq('recipient_id', userId)
            .eq('is_read', false);

        if (error) {
            console.error('Unread count error:', error.message);
            return;
        }

        setUnreadCount(count ?? 0);

    }, [userId]);

    // Fetch notifications
    const fetchNotifications = useCallback(async () => {
        if (!userId) return;

        setLoading(true);

        const { data, error } = await supabase
            .from('notifications')
            .select(`
                *,
                actor:profiles!notifications_actor_id_fkey1 (
                    id,
                    username,
                    avatar_url
                )
            `)
            .eq('recipient_id', userId)
            .order('created_at', { ascending: false })
            .limit(30);

        if (error) {
            console.error('Notifications error:', error.message);
            setLoading(false);
            return;
        }

        data.forEach(item => seenIds.current.add(item.id));

        setNotifications(data);

        await fetchUnreadCount();

        setLoading(false);

    }, [userId, fetchUnreadCount]);

    // Realtime subscription
    useEffect(() => {
        if (!userId) {
            setNotifications([]);
            setUnreadCount(0);
            setLoading(false);
            return;
        }

        let active = true;

        seenIds.current.clear();

        setNotifications([]);
        setUnreadCount(0);

        const channel = supabase
            .channel(`notifications-${userId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `recipient_id=eq.${userId}`
                },
                async (payload) => {

                    const notificationId = payload.new.id;

                    if (seenIds.current.has(notificationId)) {
                        return;
                    }

                    const { data, error } = await supabase
                        .from('notifications')
                        .select(`
                            *,
                            actor:profiles!notifications_actor_id_fkey1 (
                                id,
                                username,
                                avatar_url
                            )
                        `)
                        .eq('id', notificationId)
                        .maybeSingle();

                    if (!active || error || !data) return;

                    if (seenIds.current.has(data.id)) return;

                    seenIds.current.add(data.id);

                    setNotifications(prev =>
                        [data, ...prev].slice(0, 30)
                    );

                    await fetchUnreadCount();
                }
            )
            .subscribe();

        fetchNotifications();

        return () => {
            active = false;
            supabase.removeChannel(channel);
        };

    }, [userId, fetchNotifications, fetchUnreadCount]);

    // Mark one notification as read
    const markAsRead = async (notificationId) => {

        const { data, error } = await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('id', notificationId)
            .eq('recipient_id', userId)
            .eq('is_read', false)
            .select('id');

        if (error) {
            console.error('Mark as read error:', error.message);
            return false;
        }

        if (data.length > 0) {
            setNotifications(prev =>
                prev.map(item =>
                    item.id === notificationId
                        ? { ...item, is_read: true }
                        : item
                )
            );

            await fetchUnreadCount();
        }

        return true;
    };

    // Mark all as read
    const markAllAsRead = async () => {

        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('recipient_id', userId)
            .eq('is_read', false);

        if (error) {
            console.error('Mark all as read error:', error.message);
            return false;
        }

        setNotifications(prev =>
            prev.map(item => ({
                ...item,
                is_read: true
            }))
        );

        setUnreadCount(0);

        return true;
    };

    return {
        notifications,
        unreadCount,
        loading,
        markAsRead,
        markAllAsRead,
        fetchNotifications
    };
}