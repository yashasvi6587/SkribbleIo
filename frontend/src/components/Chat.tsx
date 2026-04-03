import React, { useState, useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';

interface ChatProps {
  socket: Socket;
  isDrawer: boolean;
}

const Chat: React.FC<ChatProps> = ({ socket, isDrawer }) => {
  const [messages, setMessages] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // AUTO SCROLL
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // SOCKET EVENTS
  useEffect(() => {
    socket.on('guess_result', (data) => {
      if (data.correct) {
        setMessages(prev => [
          ...prev,
          `🎉 ${data.playerName} guessed correctly! +${data.points}`
        ]);
      } else {
        setMessages(prev => [
          ...prev,
          `❌ ${data.playerId} guessed wrong`
        ]);
      }
    });

    socket.on('chat_message', (data) => {
      setMessages(prev => [
        ...prev,
        `💬 ${data.playerName}: ${data.text}`
      ]);
    });

    socket.on('hint', (data) => {
      setMessages(prev => [
        ...prev,
        `💡 Hint: ${data.hint}`
      ]);
    });

    socket.on('round_end', (data) => {
      setMessages(prev => [
        ...prev,
        `🟢 Word was: ${data.word}`
      ]);
    });

    return () => {
      socket.off('guess_result');
      socket.off('chat_message');
      socket.off('hint');
      socket.off('round_end');
    };
  }, [socket]);

  // SEND MESSAGE
  const sendMessage = () => {
    if (!input.trim()) return;

    if (isDrawer) {
      socket.emit('chat', { text: input });
    } else {
      socket.emit('guess', { text: input });
    }

    setInput('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') sendMessage();
  };

  return (
    <div className="chat-box">
      <h3>💬 Chat</h3>

      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className="chat-message">
            {msg}
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      <input
        className="chat-input"
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyPress}
        placeholder={isDrawer ? "Chat with players..." : "Guess the word..."}
      />

      <button className="chat-button" onClick={sendMessage}>
        Send
      </button>
    </div>
  );
};

export default Chat;