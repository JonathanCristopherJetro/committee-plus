import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
  Pressable,
  Clipboard,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Image } from 'react-native';
import { COLORS, FONT_SIZE, SPACING, FONTS } from '../../constants/theme';
import {
  getMessages,
  sendMessage,
  deleteMessage,
  sendImageMessage,
  markRoomAsRead,
  getChatRoom,
  type ChatMessage,
  type ChatRoom,
} from '../../services/chatService';
import { supabase } from '../../services/supabase';

type ChatRoomScreenRouteProp = RouteProp<
  { ChatRoom: { roomId: string; roomName: string } },
  'ChatRoom'
>;

export const ChatRoomScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<ChatRoomScreenRouteProp>();
  const { roomId, roomName } = route.params;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [userId, setUserId] = useState<string>('');
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<ChatMessage | null>(null);
  const [showMessageMenu, setShowMessageMenu] = useState(false);
  
  // Image viewer states
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [viewerImages, setViewerImages] = useState<{ uri: string }[]>([]);
  
  // Image editor state
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [selectedImageUri, setSelectedImageUri] = useState<string>('');
  const [editedImageUri, setEditedImageUri] = useState<string>('');

  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    fetchUserId();
  }, []);

  useEffect(() => {
    if (userId && roomId) {
      fetchMessages();
      fetchRoomDetails();
    }
  }, [userId, roomId]);

  const fetchRoomDetails = async () => {
    try {
      const roomData = await getChatRoom(roomId);
      if (roomData) {
        setRoom(roomData);
      }
    } catch (error) {
      console.error('Error fetching room details:', error);
    }
  };

  // Mark room as read when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      if (roomId && userId) {
        // Mark as read when screen is focused
        markRoomAsRead(roomId).then((success) => {
          if (success) {
            console.log('✅ Room marked as read on focus:', roomId);
          }
        });
      }
    }, [roomId, userId])
  );

  // Keyboard listener to auto-scroll when keyboard appears
  useEffect(() => {
    const keyboardWillShowListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    );

    return () => {
      keyboardWillShowListener.remove();
    };
  }, []);

  const fetchUserId = async () => {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();

      if (error) {
        console.error('Auth error:', error.message);
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setUserId(session.user.id);
          return;
        }
        return;
      }

      if (user) {
        setUserId(user.id);
      }
    } catch (error) {
      console.error('Error fetching user:', error);
    }
  };

  const fetchMessages = async (silent = false) => {
    try {
      if (!silent && messages.length === 0) {
        setLoading(true);
      }

      const fetchedMessages = await getMessages(roomId);
      setMessages(fetchedMessages);

      // Mark room as read after fetching messages
      if (fetchedMessages.length > 0) {
        await markRoomAsRead(roomId);
      }

      // Auto-scroll to bottom when new messages arrive
      if (fetchedMessages.length > messages.length) {
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchMessages();
    setRefreshing(false);
  };

  const handleSend = async () => {
    if (!inputText.trim() || sending) return;

    const messageText = inputText.trim();
    const replyToId = replyTo?.id;
    
    setInputText(''); // Clear input immediately
    setReplyTo(null); // Clear reply
    setSending(true);

    try {
      await sendMessage(roomId, messageText, 'text', replyToId);

      // Fetch messages to get the new one
      await fetchMessages(true);

      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('Error sending message:', error);
      // Restore text on error
      setInputText(messageText);
      setReplyTo(replyTo);
    } finally {
      setSending(false);
    }
  };

  const handlePickImage = async () => {
    try {
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need camera roll permissions to upload images.');
        return;
      }

      // Pick image - No forced editing, user can choose as-is
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false, // ✅ Allow user to pick without forced crop
        quality: 0.8, // Compress to 80% quality
        exif: false, // Don't need EXIF data
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        
        // Show image editor modal
        setSelectedImageUri(asset.uri);
        setEditedImageUri(asset.uri);
        setShowImageEditor(true);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleImageEdit = async (action: 'crop' | 'rotate' | 'send' | 'cancel' | 'crop-square' | 'crop-portrait' | 'crop-landscape') => {
    try {
      if (action === 'cancel') {
        setShowImageEditor(false);
        setSelectedImageUri('');
        setEditedImageUri('');
        return;
      }

      if (action === 'send') {
        // Send the image (edited or original) with compression to avoid 413
        setSending(true);
        setShowImageEditor(false);

        try {
          // Ensure size under limits: resize to max width 1280 and compress 0.7
          const optimized = await ImageManipulator.manipulateAsync(
            editedImageUri,
            [{ resize: { width: 1280 } }],
            { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
          );

          const success = await sendImageMessage(
            roomId,
            optimized.uri,
            'image.jpg',
            inputText.trim() || undefined
          );

          if (!success) {
            Alert.alert('Upload Failed', 'Failed to upload image. Please check your connection and storage permissions.');
            return;
          }

          setInputText('');
          setSelectedImageUri('');
          setEditedImageUri('');
          await fetchMessages(true);

          setTimeout(() => {
            flatListRef.current?.scrollToEnd({ animated: true });
          }, 100);
        } catch (error) {
          console.error('Error sending image:', error);
          Alert.alert('Error', 'Failed to send image message. Please try again.');
        } finally {
          setSending(false);
        }
        return;
      }

      if (action === 'crop') {
        // Show crop options dialog
        Alert.alert(
          'Crop Image',
          'Choose crop aspect ratio:',
          [
            {
              text: 'Square (1:1)',
              onPress: () => handleImageEdit('crop-square'),
            },
            {
              text: 'Portrait (3:4)',
              onPress: () => handleImageEdit('crop-portrait'),
            },
            {
              text: 'Landscape (4:3)',
              onPress: () => handleImageEdit('crop-landscape'),
            },
            {
              text: 'Cancel',
              style: 'cancel',
            },
          ]
        );
        return;
      }

      // Crop with specific ratios
      if (action.startsWith('crop-')) {
        // Get image dimensions first
        const imageInfo = await ImageManipulator.manipulateAsync(
          editedImageUri,
          [],
          { compress: 1 }
        );

        let cropWidth = imageInfo.width;
        let cropHeight = imageInfo.height;
        let originX = 0;
        let originY = 0;

        if (action === 'crop-square') {
          // Square crop (1:1)
          const size = Math.min(imageInfo.width, imageInfo.height);
          cropWidth = size;
          cropHeight = size;
          originX = (imageInfo.width - size) / 2;
          originY = (imageInfo.height - size) / 2;
        } else if (action === 'crop-portrait') {
          // Portrait (3:4)
          if (imageInfo.width / imageInfo.height > 3 / 4) {
            cropWidth = imageInfo.height * (3 / 4);
            originX = (imageInfo.width - cropWidth) / 2;
          } else {
            cropHeight = imageInfo.width * (4 / 3);
            originY = (imageInfo.height - cropHeight) / 2;
          }
        } else if (action === 'crop-landscape') {
          // Landscape (4:3)
          if (imageInfo.width / imageInfo.height < 4 / 3) {
            cropWidth = imageInfo.height * (4 / 3);
            originX = (imageInfo.width - cropWidth) / 2;
          } else {
            cropHeight = imageInfo.width * (3 / 4);
            originY = (imageInfo.height - cropHeight) / 2;
          }
        }

        const manipResult = await ImageManipulator.manipulateAsync(
          editedImageUri,
          [
            {
              crop: {
                originX,
                originY,
                width: cropWidth,
                height: cropHeight,
              },
            },
          ],
          { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
        );
        
        setEditedImageUri(manipResult.uri);
      }

      if (action === 'rotate') {
        // Rotate 90 degrees
        const manipResult = await ImageManipulator.manipulateAsync(
          editedImageUri,
          [{ rotate: 90 }],
          { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
        );
        setEditedImageUri(manipResult.uri);
      }
    } catch (error) {
      console.error('Error editing image:', error);
      Alert.alert('Error', 'Failed to edit image');
    }
  };

  const handleImagePress = (imageUrl: string) => {
    // Extract all image messages URLs
    const imageMessages = messages.filter(
      (msg) => msg.message_type === 'image' && msg.metadata?.file_url
    );
    
    const images = imageMessages.map((msg) => ({
      uri: msg.metadata?.file_url || '',
    }));

    // Find current image index
    const index = imageMessages.findIndex(
      (msg) => msg.metadata?.file_url === imageUrl
    );

    setViewerImages(images);
    setCurrentImageIndex(index >= 0 ? index : 0);
    setImageViewerVisible(true);
  };

  const handleRefreshOld = async () => {
    setRefreshing(true);
    await fetchMessages(true);
    setRefreshing(false);
  };

  const handleLongPress = (message: ChatMessage) => {
    setSelectedMessage(message);
    setShowMessageMenu(true);
  };

  const handleReply = () => {
    if (selectedMessage) {
      setReplyTo(selectedMessage);
      setShowMessageMenu(false);
      setSelectedMessage(null);
    }
  };

  const handleDelete = async () => {
    if (!selectedMessage) return;

    Alert.alert(
      'Delete Message',
      'Are you sure you want to delete this message?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteMessage(selectedMessage.id);
            if (success) {
              await fetchMessages(true);
            } else {
              Alert.alert('Error', 'Failed to delete message');
            }
            setShowMessageMenu(false);
            setSelectedMessage(null);
          },
        },
      ]
    );
  };

  const handleCopy = () => {
    if (selectedMessage && !selectedMessage.is_deleted) {
      Clipboard.setString(selectedMessage.message);
      Alert.alert('Copied', 'Message copied to clipboard');
    }
    setShowMessageMenu(false);
    setSelectedMessage(null);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const formatDateSeparator = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
      });
    }
  };

  const shouldShowDateSeparator = (currentMsg: ChatMessage, prevMsg: ChatMessage | null) => {
    if (!prevMsg) return true;

    const currentDate = new Date(currentMsg.created_at).toDateString();
    const prevDate = new Date(prevMsg.created_at).toDateString();

    return currentDate !== prevDate;
  };

  const renderMessage = ({ item, index }: { item: ChatMessage; index: number }) => {
    const isOwnMessage = item.sender_id === userId;
    const previousMessage = index > 0 ? messages[index - 1] : null;
    const nextMessage = index < messages.length - 1 ? messages[index + 1] : null;
    const showDate = shouldShowDateSeparator(item, previousMessage);
    const canDelete = isOwnMessage && !item.is_deleted;
    const hasReply = !!(item.reply_to_id && item.reply_to); // Check if message has reply
    const displayName = item.sender?.full_name || `User ${item.sender_id.slice(0, 8)}`;
    const avatarUri = item.sender?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=3BB9FF&color=fff`;
    const showLeftAvatar = !isOwnMessage && (!previousMessage || previousMessage.sender_id !== item.sender_id);
    const showLeftSpacer = !isOwnMessage && previousMessage && previousMessage.sender_id === item.sender_id;
    const isFirstGroupOther = !isOwnMessage && (!previousMessage || previousMessage.sender_id !== item.sender_id);
    const isFirstGroupOwn = isOwnMessage && (!previousMessage || previousMessage.sender_id !== item.sender_id);
    const showSenderName = !isOwnMessage && !item.is_deleted && (isFirstGroupOther || item.message_type === 'image');

    return (
      <>
        {showDate && (
          <View style={styles.dateSeparator}>
            <Text style={styles.dateSeparatorText}>
              {formatDateSeparator(item.created_at)}
            </Text>
          </View>
        )}
        <View style={[styles.messageRow, isOwnMessage ? styles.messageRowOwn : styles.messageRowOther]}>
          {showLeftAvatar ? (
            <View style={styles.avatarContainer}>
              <Image source={{ uri: avatarUri }} style={styles.avatar} />
            </View>
          ) : showLeftSpacer ? (
            <View style={styles.avatarSpacer} />
          ) : null}
          <TouchableOpacity
            style={[
              styles.messageContainer,
              isOwnMessage ? styles.ownMessageContainer : styles.otherMessageContainer,
            ]}
            onLongPress={() => handleLongPress(item)}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.messageBubble,
                isOwnMessage ? styles.ownMessageBubble : styles.otherMessageBubble,
                (!isOwnMessage && isFirstGroupOther) ? styles.otherMessageBubbleFirst : (!isOwnMessage ? styles.otherMessageBubbleFollow : null),
                (isOwnMessage && isFirstGroupOwn) ? styles.ownMessageBubbleFirst : (isOwnMessage ? styles.ownMessageBubbleFollow : null),
                item.is_deleted && styles.deletedMessageBubble,
              ]}
            >
              {showSenderName && (
                <Text style={styles.senderName}>
                  {displayName}
                </Text>
              )}

            {/* Reply Preview - New Modern Design */}
            {item.reply_to_id && item.reply_to && (
              <View style={[
                styles.replyPreview,
                item.reply_to.sender_id === userId && { borderLeftColor: '#25D366' }
              ]}>
                <View style={styles.replyContent}>
                  <Text style={[
                    styles.replyAuthor,
                    item.reply_to.sender_id === userId && styles.replyAuthorOwn
                  ]} numberOfLines={1}>
                    {item.reply_to.sender_id === userId 
                      ? 'You' 
                      : (item.reply_to.sender?.full_name || 'User')}
                  </Text>
                  <Text style={styles.replyText} numberOfLines={2}>
                    {item.reply_to.is_deleted ? '[Message deleted]' : (item.reply_to.message || 'No message')}
                  </Text>
                </View>
              </View>
            )}

            {/* Image Message */}
            {item.message_type === 'image' && item.metadata?.file_url && !item.is_deleted && (
              <TouchableOpacity
                onPress={() => handleImagePress(item.metadata?.file_url)}
                activeOpacity={0.8}
              >
                <Image
                  source={{ uri: item.metadata.file_url }}
                  style={styles.messageImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            )}

            {/* Text Message or Image Caption */}
            {((item.message_type === 'text' && !item.is_deleted) || 
              (item.message_type === 'image' && item.message && item.message.trim() !== '📷 Image' && !item.is_deleted) ||
              item.is_deleted) && (
              <Text
                style={[
                  styles.messageText,
                  isOwnMessage ? styles.ownMessageText : styles.otherMessageText,
                  item.is_deleted && styles.deletedMessageText,
                ]}
              >
                {item.is_deleted ? '🚫 This message was deleted' : item.message}
              </Text>
            )}

            {/* Time and Edit Indicator */}
            <View style={styles.messageFooter}>
              <Text
                style={[
                  styles.messageTime,
                  isOwnMessage ? styles.ownMessageTime : styles.otherMessageTime,
                ]}
              >
                {formatTime(item.created_at)}
              </Text>
              {item.is_edited && !item.is_deleted && (
                <Text style={styles.editedIndicator}> (edited)</Text>
              )}
            </View>
            </View>
          </TouchableOpacity>
          {/* No avatar for own messages */}
        </View>
      </>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="chatbubbles-outline" size={64} color={COLORS.textLight} />
      <Text style={styles.emptyTitle}>No Messages Yet</Text>
      <Text style={styles.emptyText}>
        Send a message to start the conversation
      </Text>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {roomName}
          </Text>
          <View style={styles.headerRight} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading messages...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
      <TouchableOpacity
        style={styles.headerTitleContainer}
        onPress={() => {
          // Refresh room data before navigating to ensure we have latest event name
          if (roomId) {
            fetchRoomDetails();
          }
          navigation.navigate('ChatRoomDetail', {
            roomId,
            roomType: room?.type || 'group',
            roomName: room?.name || roomName // Pass current room name, but also rely on fetch
          });
        }}
      >
            <Text style={styles.headerTitle} numberOfLines={1}>
              {roomName}
            </Text>
            <Ionicons name="chevron-down" size={16} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleRefresh} style={styles.headerRight}>
            <Ionicons name="refresh" size={24} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        {/* Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
            />
          }
          onContentSizeChange={() => {
            if (messages.length > 0) {
              flatListRef.current?.scrollToEnd({ animated: false });
            }
          }}
        />

        {/* Input Area */}
        <View style={styles.inputContainer}>
          {/* Reply Preview */}
          {replyTo && (
            <View style={styles.replyInputPreview}>
              <View style={styles.replyInputContent}>
                <Ionicons name="return-down-forward" size={16} color={COLORS.primary} />
                <View style={styles.replyInputText}>
                  <Text style={styles.replyInputAuthor} numberOfLines={1}>
                    {replyTo.sender?.full_name || 'User'}
                  </Text>
                  <Text style={styles.replyInputMessage} numberOfLines={1}>
                    {replyTo.is_deleted ? '[Message deleted]' : replyTo.message}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setReplyTo(null)} style={styles.replyInputClose}>
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
          )}

          {/* Input Row */}
          <View style={styles.inputRow}>
            {/* Image Button */}
            <TouchableOpacity
              style={styles.imageButton}
              onPress={handlePickImage}
              disabled={sending}
            >
              <Ionicons name="image" size={24} color={COLORS.primary} />
            </TouchableOpacity>

            {/* Text Input */}
            <TextInput
              style={styles.input}
              placeholder="Type a message..."
              placeholderTextColor={COLORS.textSecondary}
              value={inputText}
              onChangeText={setInputText}
              onFocus={() => {
                // Scroll to bottom when input is focused
                setTimeout(() => {
                  flatListRef.current?.scrollToEnd({ animated: true });
                }, 300);
              }}
              multiline
              maxLength={1000}
            />

            {/* Send Button */}
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!inputText.trim() || sending) && styles.sendButtonDisabled,
              ]}
              onPress={handleSend}
              disabled={!inputText.trim() || sending}
            >
              {sending ? (
                <ActivityIndicator size="small" color={COLORS.textWhite} />
              ) : (
                <Ionicons
                  name="send"
                  size={20}
                  color={inputText.trim() ? COLORS.textWhite : COLORS.textSecondary}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Message Menu Modal */}
        <Modal
          visible={showMessageMenu}
          transparent
          animationType="fade"
          onRequestClose={() => setShowMessageMenu(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowMessageMenu(false)}
          >
            <View style={styles.messageMenuModal} onStartShouldSetResponder={() => true}>
              <Text style={styles.messageMenuTitle}>Message Options</Text>

              <TouchableOpacity style={styles.messageMenuItem} onPress={handleReply}>
                <Ionicons name="return-down-forward" size={20} color={COLORS.text} />
                <Text style={styles.messageMenuText}>Reply</Text>
              </TouchableOpacity>

              {selectedMessage && selectedMessage.sender_id === userId && !selectedMessage.is_deleted && (
                <TouchableOpacity style={styles.messageMenuItem} onPress={handleDelete}>
                  <Ionicons name="trash" size={20} color={COLORS.danger} />
                  <Text style={[styles.messageMenuText, { color: COLORS.danger }]}>Delete</Text>
                </TouchableOpacity>
              )}

              {!selectedMessage?.is_deleted && (
                <TouchableOpacity style={styles.messageMenuItem} onPress={handleCopy}>
                  <Ionicons name="copy" size={20} color={COLORS.text} />
                  <Text style={styles.messageMenuText}>Copy</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.messageMenuItem, styles.messageMenuCancel]}
                onPress={() => setShowMessageMenu(false)}
              >
                <Text style={styles.messageMenuCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Modal>

        {/* Image Viewer - Full Screen */}
        <Modal
          visible={imageViewerVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setImageViewerVisible(false)}
        >
          <View style={styles.imageViewerContainer}>
            <TouchableOpacity
              style={styles.imageViewerClose}
              onPress={() => setImageViewerVisible(false)}
            >
              <Ionicons name="close" size={30} color="white" />
            </TouchableOpacity>

            {viewerImages.length > 0 && (
              <Image
                source={viewerImages[currentImageIndex]}
                style={styles.imageViewerImage}
                resizeMode="contain"
              />
            )}

            {/* Navigation arrows for multiple images */}
            {viewerImages.length > 1 && (
              <View style={styles.imageViewerNav}>
                {currentImageIndex > 0 && (
                  <TouchableOpacity
                    style={[styles.imageViewerNavButton, styles.imageViewerNavLeft]}
                    onPress={() => setCurrentImageIndex(currentImageIndex - 1)}
                  >
                    <Ionicons name="chevron-back" size={24} color="white" />
                  </TouchableOpacity>
                )}

                {currentImageIndex < viewerImages.length - 1 && (
                  <TouchableOpacity
                    style={[styles.imageViewerNavButton, styles.imageViewerNavRight]}
                    onPress={() => setCurrentImageIndex(currentImageIndex + 1)}
                  >
                    <Ionicons name="chevron-forward" size={24} color="white" />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Image counter */}
            {viewerImages.length > 1 && (
              <View style={styles.imageViewerCounter}>
                <Text style={styles.imageViewerCounterText}>
                  {currentImageIndex + 1} / {viewerImages.length}
                </Text>
              </View>
            )}
          </View>
        </Modal>

        {/* Image Editor Modal */}
        <Modal
          visible={showImageEditor}
          transparent={false}
          animationType="slide"
          onRequestClose={() => handleImageEdit('cancel')}
        >
          <SafeAreaView style={styles.imageEditorContainer}>
            {/* Header */}
            <View style={styles.imageEditorHeader}>
              <TouchableOpacity onPress={() => handleImageEdit('cancel')}>
                <Ionicons name="close" size={28} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.imageEditorTitle}>Edit Image</Text>
              <TouchableOpacity onPress={() => handleImageEdit('send')}>
                <Ionicons name="checkmark" size={28} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            {/* Image Preview */}
            <View style={styles.imageEditorPreview}>
              {editedImageUri ? (
                <Image
                  source={{ uri: editedImageUri }}
                  style={styles.imageEditorImage}
                  resizeMode="contain"
                />
              ) : null}
            </View>

            {/* Editor Tools */}
            <View style={styles.imageEditorTools}>
              <TouchableOpacity
                style={styles.imageEditorButton}
                onPress={() => handleImageEdit('crop')}
              >
                <Ionicons name="crop" size={24} color={COLORS.primary} />
                <Text style={styles.imageEditorButtonText}>Crop</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.imageEditorButton}
                onPress={() => handleImageEdit('rotate')}
              >
                <Ionicons name="sync" size={24} color={COLORS.primary} />
                <Text style={styles.imageEditorButtonText}>Rotate</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.imageEditorButton}
                onPress={() => handleImageEdit('send')}
              >
                <Ionicons name="send" size={24} color={COLORS.primary} />
                <Text style={styles.imageEditorButtonText}>Send</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: SPACING.xs,
  },
  headerTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
  },
  headerTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  headerRight: {
    padding: SPACING.xs,
    width: 40,
    alignItems: 'flex-end',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  messagesList: {
    padding: SPACING.md,
    flexGrow: 1,
  },
  dateSeparator: {
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  dateSeparatorText: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    backgroundColor: COLORS.card,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
  },
  messageContainer: {
    marginBottom: SPACING.sm,
    maxWidth: '78%',
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  messageRowOwn: {
    justifyContent: 'flex-end',
  },
  messageRowOther: {
    justifyContent: 'flex-start',
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.backgroundSecondary,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  avatarSpacer: {
    width: 32,
    height: 32,
  },
  ownMessageContainer: {
    alignSelf: 'flex-end',
  },
  otherMessageContainer: {
    alignSelf: 'flex-start',
  },
  messageBubble: {
    padding: SPACING.md,
    borderRadius: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  ownMessageBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  ownMessageBubbleFirst: {
    borderTopRightRadius: 0,
    borderBottomRightRadius: 16,
  },
  ownMessageBubbleFollow: {
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
  },
  otherMessageBubble: {
    backgroundColor: COLORS.card,
    borderBottomLeftRadius: 4,
  },
  otherMessageBubbleFirst: {
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 16,
  },
  otherMessageBubbleFollow: {
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
  },
  senderName: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  messageText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    lineHeight: 20,
  },
  ownMessageText: {
    color: COLORS.textWhite,
  },
  otherMessageText: {
    color: COLORS.text,
  },
  messageTime: {
    fontSize: FONT_SIZE.xs - 1,
    fontFamily: FONTS.regular,
    marginTop: SPACING.xs,
  },
  ownMessageTime: {
    color: COLORS.textWhite,
    opacity: 0.8,
    textAlign: 'right',
  },
  otherMessageTime: {
    color: COLORS.textSecondary,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl * 3,
  },
  emptyTitle: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginTop: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  emptyText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  inputContainer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 20,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingTop: Platform.OS === 'ios' ? SPACING.sm + 2 : SPACING.sm,
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    maxHeight: 100,
    marginRight: SPACING.sm,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.textLight,
  },
  // Reply Preview Styles (in Message Bubble) - NEW MODERN DESIGN
  replyPreview: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)', // Slightly darker for contrast
    paddingLeft: SPACING.md,
    paddingRight: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
    borderRadius: 8,
    marginBottom: SPACING.md,
    flexDirection: 'column', // Changed to column for better layout
    borderLeftWidth: 4, // Thicker bar
    borderLeftColor: COLORS.primary,
    minHeight: 60, // Taller minimum height
    width: '100%', // Full width of bubble
  },
  replyBar: {
    // Tidak digunakan lagi, diganti dengan borderLeft
    display: 'none',
  },
  replyBarOwn: {
    // Style khusus untuk own message reply
  },
  replyContent: {
    flex: 1,
    width: '100%', // Ensure full width
  },
  replyAuthor: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    marginBottom: 4,
    flexShrink: 0,
  },
  replyAuthorOwn: {
    color: '#25D366', // WhatsApp green for "You"
  },
  replyText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: 'rgba(255, 255, 255, 0.9)', // Very bright for readability
    lineHeight: 20,
    flexWrap: 'wrap', // Allow text to wrap
  },
  // Image Message Styles
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginVertical: SPACING.xs,
  },
  // Deleted Message Styles
  deletedMessageBubble: {
    backgroundColor: COLORS.backgroundSecondary,
    opacity: 0.7,
  },
  deletedMessageText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  // Message Footer Styles
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: SPACING.xs,
  },
  editedIndicator: {
    fontSize: FONT_SIZE.xs - 1,
    fontFamily: FONTS.regular,
    marginRight: SPACING.xs,
    opacity: 0.7,
    fontStyle: 'italic',
  },
  // Reply Input Preview Styles (above input area)
  replyInputPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.backgroundSecondary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  replyInputContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  replyInputText: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  replyInputAuthor: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  replyInputMessage: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  replyInputClose: {
    padding: SPACING.xs,
  },
  // Input Row Styles
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  imageButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.xs,
  },
  // Message Menu Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  messageMenuModal: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  messageMenuTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  messageMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  messageMenuText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginLeft: SPACING.md,
  },
  messageMenuCancel: {
    borderBottomWidth: 0,
    marginTop: SPACING.sm,
    justifyContent: 'center',
  },
  messageMenuCancelText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.bold,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  // Image Editor Modal Styles
  imageEditorContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  imageEditorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  imageEditorTitle: {
    fontSize: FONT_SIZE.lg,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  imageEditorPreview: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageEditorImage: {
    width: '100%',
    height: '100%',
  },
  imageEditorTools: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  imageEditorButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  imageEditorButtonText: {
    fontSize: FONT_SIZE.sm,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginTop: SPACING.xs,
  },
  // Image Viewer Modal Styles
  imageViewerContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageViewerClose: {
    position: 'absolute',
    top: SPACING.lg,
    right: SPACING.lg,
    zIndex: 1,
    padding: SPACING.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
  },
  imageViewerImage: {
    width: '90%',
    height: '80%',
  },
  imageViewerNav: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  imageViewerNavButton: {
    padding: SPACING.md,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageViewerNavLeft: {
    // Left positioning will be handled by flexbox
  },
  imageViewerNavRight: {
    // Right positioning will be handled by flexbox
  },
  imageViewerCounter: {
    position: 'absolute',
    bottom: SPACING.lg,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  imageViewerCounterText: {
    fontSize: FONT_SIZE.base,
    fontFamily: FONTS.medium,
    color: 'white',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
  },
});

export default ChatRoomScreen;
