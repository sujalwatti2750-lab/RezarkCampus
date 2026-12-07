
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';

type Message = {
  id: string;
  text: string;
  sender: 'user' | 'assistant';
};

const suggestions = [
  'How do I raise a service request?',
  'How can I track my request?',
  'What services are available?',
  'How do I get campus support?',
];

export default function AssistantScreen() {
  const router = useRouter();
  const messageSequence = useRef(0);

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text:
        "Hello! I'm Rezark AI.\n\nI'm your intelligent campus assistant. Ask me about campus services, technology, academics, or anything you'd like help understanding.\n\nHow can I help you today?",
    },
  ]);

  const sendMessage = async (question: string) => {
    const trimmed = question.trim();

    if (!trimmed || isTyping) return;

    const userMessage: Message = {
      id: `${messageSequence.current++}-user`,
      sender: 'user',
      text: trimmed,
    };

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput('');
    setIsTyping(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error('Please sign in again to use Rezark AI.');
      }

      const conversationHistory = updatedMessages
        .filter((message) => message.id !== 'welcome')
        .slice(-20)
        .map((message) => ({
          role: message.sender === 'user' ? 'user' : 'model',
          text: message.text,
        }));

      const { data, error } = await supabase.functions.invoke(
        'campus-assistant',
        {
          body: {
            messages: conversationHistory,
          },
        },
      );

      if (error) {
        console.error('Rezark AI function error:', error);
        throw new Error(
          'I could not connect to the AI service. Please try again.',
        );
      }

      if (!data?.reply || typeof data.reply !== 'string') {
        throw new Error(
          data?.error || 'I could not generate a response. Please try again.',
        );
      }

      setMessages((previous) => [
        ...previous,
        {
          id: `${messageSequence.current++}-assistant`,
          sender: 'assistant',
          text: data.reply,
        },
      ]);
    } catch (error) {
      console.error('Rezark AI error:', error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.';

      setMessages((previous) => [
        ...previous,
        {
          id: `${messageSequence.current++}-error`,
          sender: 'assistant',
          text: errorMessage,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={21} color="#172D55" />
          </TouchableOpacity>

          <View style={styles.headerIcon}>
            <Ionicons name="sparkles" size={21} color="#315FC4" />
          </View>

          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Rezark AI</Text>
            <Text style={styles.headerSubtitle}>
              Intelligent campus assistant
            </Text>
          </View>

          <View style={styles.statusDot} />
        </View>

        <ScrollView
          style={styles.chat}
          contentContainerStyle={styles.chatContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.dateLabel}>
            <Text style={styles.dateLabelText}>REZARK AI ASSISTANT</Text>
          </View>

          {messages.map((message) => {
            const isUser = message.sender === 'user';

            return (
              <View
                key={message.id}
                style={[
                  styles.messageRow,
                  isUser && styles.userMessageRow,
                ]}
              >
                {!isUser && (
                  <View style={styles.botAvatar}>
                    <Ionicons
                      name="sparkles"
                      size={16}
                      color="#315FC4"
                    />
                  </View>
                )}

                <View
                  style={[
                    styles.messageBubble,
                    isUser ? styles.userBubble : styles.assistantBubble,
                  ]}
                >
                  {!isUser && (
                    <Text style={styles.senderLabel}>
                      REZARK AI
                    </Text>
                  )}

                  <Text
                    style={[
                      styles.messageText,
                      isUser && styles.userMessageText,
                    ]}
                  >
                    {message.text}
                  </Text>
                </View>
              </View>
            );
          })}

          {isTyping && (
            <View style={styles.typingRow}>
              <View style={styles.botAvatar}>
                <Ionicons name="sparkles" size={16} color="#315FC4" />
              </View>

              <View style={styles.typingBubble}>
                <Text style={styles.typingText}>
                  Rezark AI is thinking...
                </Text>
              </View>
            </View>
          )}

          {messages.length === 1 && (
            <View style={styles.suggestionsSection}>
              <Text style={styles.suggestionsTitle}>
                SUGGESTED QUESTIONS
              </Text>

              {suggestions.map((question) => (
                <TouchableOpacity
                  key={question}
                  style={styles.suggestion}
                  onPress={() => sendMessage(question)}
                  activeOpacity={0.75}
                  disabled={isTyping}
                >
                  <Text style={styles.suggestionText}>
                    {question}
                  </Text>

                  <Ionicons
                    name="arrow-forward"
                    size={16}
                    color="#315FC4"
                  />
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.disclaimer}>
            <Ionicons
              name="information-circle-outline"
              size={15}
              color="#8995A6"
            />

            <Text style={styles.disclaimerText}>
              AI-generated responses may be inaccurate. Confirm university
              policies and urgent matters with authorised campus staff.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.inputArea}>
          <View style={styles.inputBox}>
            <TextInput
              style={styles.textInput}
              value={input}
              onChangeText={setInput}
              placeholder="Ask Rezark AI anything..."
              placeholderTextColor="#9AA5B5"
              multiline
              maxLength={4000}
              editable={!isTyping}
              returnKeyType="send"
              onSubmitEditing={() => sendMessage(input)}
            />

            <TouchableOpacity
              style={[
                styles.sendButton,
                (!input.trim() || isTyping) && styles.sendButtonDisabled,
              ]}
              onPress={() => sendMessage(input)}
              disabled={!input.trim() || isTyping}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <Text style={styles.inputFooter}>
            REZARK CAMPUS · POWERED BY AI
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },
  keyboard: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 17,
    paddingVertical: 13,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9EDF3',
  },
  backButton: {
    width: 35,
    height: 40,
    justifyContent: 'center',
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#EAF0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    marginLeft: 11,
  },
  headerTitle: {
    color: '#172D55',
    fontSize: 14,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#8995A6',
    fontSize: 10,
    marginTop: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: '#26A477',
    marginLeft: 8,
  },
  chat: {
    flex: 1,
  },
  chatContent: {
    paddingHorizontal: 17,
    paddingTop: 19,
    paddingBottom: 25,
  },
  dateLabel: {
    alignSelf: 'center',
    backgroundColor: '#E9EEF6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 21,
  },
  dateLabelText: {
    color: '#718096',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 17,
    gap: 9,
  },
  userMessageRow: {
    justifyContent: 'flex-end',
  },
  botAvatar: {
    width: 31,
    height: 31,
    borderRadius: 11,
    backgroundColor: '#E5EDFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageBubble: {
    maxWidth: '85%',
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  assistantBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EDF3',
    borderBottomLeftRadius: 5,
  },
  userBubble: {
    backgroundColor: '#263F70',
    borderBottomRightRadius: 5,
  },
  senderLabel: {
    color: '#315FC4',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  messageText: {
    color: '#34445D',
    fontSize: 12,
    lineHeight: 20,
  },
  userMessageText: {
    color: '#FFFFFF',
  },
  suggestionsSection: {
    marginTop: 8,
    marginLeft: 40,
    gap: 9,
  },
  suggestionsTitle: {
    color: '#8995A6',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  suggestion: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E9F2',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  suggestionText: {
    flex: 1,
    color: '#34445D',
    fontSize: 11,
    fontWeight: '600',
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 17,
  },
  typingBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EDF3',
    borderRadius: 14,
    padding: 12,
  },
  typingText: {
    color: '#8995A6',
    fontSize: 10,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 24,
    paddingHorizontal: 5,
  },
  disclaimerText: {
    flex: 1,
    color: '#8995A6',
    fontSize: 9,
    lineHeight: 15,
  },
  inputArea: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingTop: 12,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: '#E9EDF3',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#F3F6FA',
    borderWidth: 1,
    borderColor: '#E4EAF2',
    borderRadius: 17,
    paddingLeft: 14,
    paddingRight: 7,
    paddingVertical: 7,
  },
  textInput: {
    flex: 1,
    color: '#263957',
    fontSize: 12,
    lineHeight: 19,
    maxHeight: 90,
    minHeight: 39,
    paddingTop: 10,
    paddingBottom: 8,
  },
  sendButton: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: '#315FC4',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sendButtonDisabled: {
    backgroundColor: '#A8B8D7',
  },
  inputFooter: {
    textAlign: 'center',
    color: '#A1AAB8',
    fontSize: 8,
    letterSpacing: 1.2,
    marginTop: 9,
  },
});
