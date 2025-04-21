import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Clock, Play, Pause, RotateCcw } from "lucide-react";

export default function PomodoroTimer() {
  // Timer states
  const [workMinutes, setWorkMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [seconds, setSeconds] = useState(0);
  const [minutes, setMinutes] = useState(workMinutes);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState('work');
  const [showSettings, setShowSettings] = useState(false);

  // Add session counter
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [dailyGoal] = useState(4); // Default 4 sessions per day

  // Reset timer function
  const resetTimer = () => {
    setIsRunning(false);
    setMode('work');
    setMinutes(workMinutes);
    setSeconds(0);
    toast.info('Timer reset');
  };

  // Toggle timer function
  const toggleTimer = () => {
    setIsRunning(!isRunning);
    if (!isRunning) {
      setShowSettings(false); // Hide settings when starting timer
    }
  };

  // Toggle settings visibility
  const toggleSettings = () => {
    if (!isRunning) {
      setShowSettings(!showSettings);
    }
  };

  // Handle work minutes change
  const handleWorkMinutesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value > 0 && value <= 60) {
      setWorkMinutes(value);
    }
  };

  // Handle break minutes change
  const handleBreakMinutesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value > 0 && value <= 30) {
      setBreakMinutes(value);
    }
  };

  // Timer logic
  useEffect(() => {
    let interval = null;
    
    if (isRunning) {
      interval = setInterval(() => {
        if (seconds === 0) {
          if (minutes === 0) {
            // Timer completed, switch modes
            if (mode === 'work') {
              setMode('break');
              setMinutes(breakMinutes);
              toast.success('Work session completed! Time for a break.');
              setSessionsCompleted(prev => prev + 1);
            } else {
              setMode('work');
              setMinutes(workMinutes);
              toast.success('Break completed! Back to work.');
            }
          } else {
            // Decrement minutes
            setMinutes(minutes - 1);
            setSeconds(59);
          }
        } else {
          // Decrement seconds
          setSeconds(seconds - 1);
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, minutes, seconds, mode, workMinutes, breakMinutes]);

  // Update minutes when work/break duration changes
  useEffect(() => {
    if (!isRunning && mode === 'work') {
      setMinutes(workMinutes);
    }
  }, [workMinutes, isRunning, mode]);

  useEffect(() => {
    if (!isRunning && mode === 'break') {
      setMinutes(breakMinutes);
    }
  }, [breakMinutes, isRunning, mode]);

  // Format time display
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  const isWorkMode = mode === 'work';
  
  // Calculate progress percentage for progress bar
  const totalSeconds = (isWorkMode ? workMinutes : breakMinutes) * 60;
  const elapsedSeconds = (minutes * 60) + seconds;
  const remainingPercentage = (elapsedSeconds / totalSeconds) * 100;

  return (
    <div className="relative w-full max-w-md mx-auto backdrop-blur-sm bg-opacity-20 bg-gray-900 rounded-xl shadow-lg overflow-hidden border border-gray-800">
      {/* Mode indicator - top border with animation */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${isWorkMode ? 'bg-red-500' : 'bg-green-500'} transition-all duration-300`}></div>
      
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold flex items-center">
            <Clock className="mr-2 h-4 w-4 opacity-70" />
            Focus Timer
          </h2>
          <span className={`px-3 py-1 text-xs rounded-full transition-colors duration-300 ${
            isWorkMode 
              ? 'bg-red-500/10 text-red-400 border border-red-500/20' 
              : 'bg-green-500/10 text-green-400 border border-green-500/20'
          }`}>
            {isWorkMode ? 'Focus' : 'Break'}
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1 bg-gray-800 rounded-full mb-6 overflow-hidden">
          <div 
            className={`h-full ${isWorkMode ? 'bg-red-500' : 'bg-green-500'} transition-all duration-300`}
            style={{ width: `${remainingPercentage}%` }}
          ></div>
        </div>

        {/* Timer Display */}
        <div className="relative">
          <div className="text-6xl md:text-7xl font-bold text-center my-6 font-mono tracking-tighter transition-all">
            {formattedTime}
          </div>
          
          {/* Pulse animation when running */}
          {isRunning && (
            <div className={`absolute inset-0 flex items-center justify-center ${isWorkMode ? 'text-red-500' : 'text-green-500'}`}>
              <span className="animate-ping absolute h-20 w-20 rounded-full opacity-10"></span>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex justify-center space-x-3 mb-4">
          <Button 
            onClick={toggleTimer} 
            className={`transition-all duration-300 rounded-full px-5 py-1 ${
              isRunning
                ? 'bg-gray-700 hover:bg-gray-600 text-white'
                : isWorkMode
                  ? 'bg-red-500 hover:bg-red-600 text-white' 
                  : 'bg-green-500 hover:bg-green-600 text-white'
            }`}
          >
            {isRunning ? 
              <Pause className="mr-2 h-4 w-4" /> : 
              <Play className="mr-2 h-4 w-4" />
            }
            {isRunning ? 'Pause' : 'Start'}
          </Button>
          <Button 
            onClick={resetTimer} 
            variant="outline" 
            className="border-gray-700 hover:bg-gray-800 text-gray-300 rounded-full px-4 py-1"
          >
            <RotateCcw className="mr-2 h-4 w-4" /> Reset
          </Button>
        </div>

        {/* Settings toggle */}
        <div className="mt-3">
          <button 
            onClick={toggleSettings}
            disabled={isRunning}
            className={`text-xs text-center w-full py-1 rounded transition-colors ${
              isRunning ? 'text-gray-500 cursor-not-allowed' : 'text-gray-400 hover:text-white'
            }`}
          >
            {showSettings ? 'Hide Settings' : 'Show Settings'}
          </button>
        </div>

        {/* Settings Panel - slides down */}
        <div className={`
          overflow-hidden transition-all duration-300 ease-in-out 
          ${showSettings ? 'max-h-60 opacity-100 mt-3' : 'max-h-0 opacity-0'}
        `}>
          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-800/50 rounded-lg">
            <div>
              <Label htmlFor="workMinutes" className="text-gray-400 text-xs mb-1 block">Work (min)</Label>
              <Input
                id="workMinutes"
                type="number"
                min="1"
                max="60"
                value={workMinutes}
                onChange={handleWorkMinutesChange}
                className="bg-gray-900 border-gray-700 focus:border-gray-600 h-8 text-sm rounded-md"
              />
            </div>
            <div>
              <Label htmlFor="breakMinutes" className="text-gray-400 text-xs mb-1 block">Break (min)</Label>
              <Input
                id="breakMinutes"
                type="number"
                min="1" 
                max="30"
                value={breakMinutes}
                onChange={handleBreakMinutesChange}
                className="bg-gray-900 border-gray-700 focus:border-gray-600 h-8 text-sm rounded-md"
              />
            </div>
          </div>
        </div>

        {/* Session progress display */}
        <div className="mt-4 text-center text-sm text-gray-400">
          <p>Sessions today: {sessionsCompleted}/{dailyGoal}</p>
          <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
            <div 
              className="bg-green-600 h-2.5 rounded-full transition-all"
              style={{ width: `${(sessionsCompleted/dailyGoal * 100)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}