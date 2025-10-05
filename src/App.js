import React, { useState, useRef, useEffect } from 'react';

const VoiceChatApp = () => {
  const [status, setStatus] = useState('Tap to speak');
  const [error, setError] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [threadId, setThreadId] = useState(null);
  const [audioLevels, setAudioLevels] = useState([0.3, 0.5, 0.7, 0.9, 0.7, 0.5]);
  const [isFirstRequest, setIsFirstRequest] = useState(true);
  
  const recognitionRef = useRef(null);
  const animationRef = useRef(null);
  const API_URL = 'https://langgraph-chat-agent-tts.onrender.com/chat';

  useEffect(() => {
    // Initialize Speech Recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onstart = () => {
        setIsRecording(true);
        setStatus('Listening...');
        setError('');
        startWaveAnimation();
      };

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        handleUserInput(transcript);
      };

      recognitionRef.current.onerror = (event) => {
        setError(`Error: ${event.error}`);
        setIsRecording(false);
        setStatus('Tap to speak');
        stopWaveAnimation();
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
        if (!isProcessing && !isPlaying) {
          stopWaveAnimation();
          setStatus('Tap to speak');
        }
      };
    }

    return () => {
      stopWaveAnimation();
    };
  }, [isProcessing, isPlaying]);

  const startWaveAnimation = () => {
    const animate = () => {
      setAudioLevels([
        Math.random() * 0.6 + 0.2,
        Math.random() * 0.9 + 0.3,
        Math.random() * 1,
        Math.random() * 1,
        Math.random() * 0.9 + 0.3,
        Math.random() * 0.6 + 0.2
      ]);
      animationRef.current = requestAnimationFrame(animate);
    };
    animate();
  };

  const stopWaveAnimation = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    setAudioLevels([0.3, 0.5, 0.7, 0.9, 0.7, 0.5]);
  };

  const handleMicClick = () => {
    if (!recognitionRef.current) {
      setError('Speech recognition not supported');
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  const playAudio = (base64Audio) => {
    try {
      console.log('Playing audio...');
      const byteCharacters = atob(base64Audio);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'audio/wav' });
      const audioUrl = URL.createObjectURL(blob);
      const audio = new Audio(audioUrl);
      
      audio.onplay = () => {
        setIsPlaying(true);
        setStatus('Assistant speaking...');
        startWaveAnimation();
      };
      
      audio.onended = () => {
        setIsPlaying(false);
        URL.revokeObjectURL(audioUrl);
        setStatus('Tap to speak');
        stopWaveAnimation();
      };
      
      audio.onerror = (e) => {
        console.error('Audio error:', e);
        setIsPlaying(false);
        setError('Error playing audio');
        URL.revokeObjectURL(audioUrl);
        setStatus('Tap to speak');
        stopWaveAnimation();
      };
      
      audio.play().catch(error => {
        console.error('Play error:', error);
        setIsPlaying(false);
        setError('Error playing audio');
        setStatus('Tap to speak');
        stopWaveAnimation();
      });
    } catch (error) {
      console.error('Audio processing error:', error);
      setIsPlaying(false);
      setError('Error processing audio');
      setStatus('Tap to speak');
      stopWaveAnimation();
    }
  };

  const handleUserInput = async (userText) => {
    setStatus('Processing...');
    setIsProcessing(true);
    setError('');
    startWaveAnimation();

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: userText,
          thread_id: threadId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('Response:', data);
      
      setThreadId(data.thread_id);
      setIsFirstRequest(false);
      
      if (data.audio) {
        playAudio(data.audio);
      } else {
        setStatus('Tap to speak');
        stopWaveAnimation();
      }
      
    } catch (error) {
      console.error('Error:', error);
      setError(`Error: ${error.message}`);
      setStatus('Tap to speak');
      stopWaveAnimation();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-screen w-full flex flex-col bg-black text-white overflow-hidden">
      {/* Header */}
      <div className="p-6 flex items-center justify-between">
        <button className="text-white text-2xl opacity-50">←</button>
        <h1 className="text-lg font-semibold">Voice Assistant</h1>
        <button className="text-white text-2xl opacity-50">⋮</button>
      </div>

      {/* Main Content - Centered Wave Animation */}
      <div className="flex-1 flex flex-col items-center justify-center">
        
        {/* Audio Wave Visualization */}
        <div className="flex items-end justify-center gap-3 h-48 mb-12">
          {audioLevels.map((level, index) => (
            <div
              key={index}
              className="w-3 bg-gradient-to-t from-blue-500 to-purple-500 rounded-full transition-all duration-150 ease-in-out"
              style={{
                height: `${(isRecording || isProcessing || isPlaying) ? level * 120 : 30}px`,
                opacity: (isRecording || isProcessing || isPlaying) ? 1 : 0.4
              }}
            />
          ))}
        </div>

        {/* Status Text */}
        <div className="text-center px-8">
          <p className={`text-xl font-medium mb-2 ${
            isRecording ? 'text-red-400' : 
            isPlaying ? 'text-blue-400' : 
            isProcessing ? 'text-purple-400' : 
            'text-gray-400'
          }`}>
            {status}
          </p>
          {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
          
          {/* First time info message */}
          {isFirstRequest && !isRecording && !isProcessing && !isPlaying && (
            <div className="mt-6 p-4 bg-blue-900/30 border border-blue-500/30 rounded-lg max-w-sm">
              <p className="text-sm text-blue-300">
                ℹ️ First response may take up to 50 seconds as the backend wakes up. 
                Subsequent responses will be much faster!
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="p-8 pb-16 flex items-center justify-center gap-12">
        {/* Microphone Button */}
        <button
          onClick={handleMicClick}
          disabled={isProcessing || isPlaying}
          className={`w-24 h-24 rounded-full flex items-center justify-center text-4xl transition-all duration-300 disabled:opacity-50 ${
            isRecording 
              ? 'bg-red-600 shadow-2xl shadow-red-500/50 scale-110 animate-pulse' 
              : 'bg-gradient-to-br from-blue-500 to-purple-600 shadow-2xl shadow-blue-500/50 hover:scale-105'
          }`}
        >
          {isRecording ? '⏹️' : '🎤'}
        </button>
      </div>

      {/* Bottom Indicator */}
      <div className="pb-8 flex justify-center">
        <div className="flex gap-2">
          <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
            isRecording || isProcessing || isPlaying ? 'bg-blue-500' : 'bg-gray-700'
          }`} />
          <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
            isProcessing || isPlaying ? 'bg-blue-500' : 'bg-gray-700'
          }`} />
          <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
            isPlaying ? 'bg-blue-500' : 'bg-gray-700'
          }`} />
        </div>
      </div>
    </div>
  );
};

export default VoiceChatApp;