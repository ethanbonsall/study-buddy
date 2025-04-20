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
  const [mode, setMode] = useState<'work' | 'break'>('work');

  // Reset timer function
  const resetTimer = () => {
    setIsRunning(false);
    setMode('work');
    setMinutes(workMinutes);
    setSeconds(0);
  };

  // Toggle timer function
  const toggleTimer = () => {
    setIsRunning(!isRunning);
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
    let interval: NodeJS.Timeout | null = null;
    
    if (isRunning) {
      interval = setInterval(() => {
        if (seconds === 0) {
          if (minutes === 0) {
            // Timer completed, switch modes
            if (mode === 'work') {
              setMode('break');
              setMinutes(breakMinutes);
              toast.success('Work session completed! Time for a break.');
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

  return (
    <div className="p-6 rounded-lg bg-card shadow-md">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold flex items-center">
          <Clock className="mr-2" /> Pomodoro Timer
        </h2>
        <span className={`px-3 py-1 rounded-full text-sm ${
          mode === 'work' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
        }`}>
          {mode === 'work' ? 'Work Session' : 'Break Time'}
        </span>
      </div>

      {/* Timer Display */}
      <div className="text-6xl font-bold text-center my-8">
        {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
      </div>

      {/* Controls */}
      <div className="flex justify-center space-x-4 mb-8">
        <Button onClick={toggleTimer} variant="default" size="lg">
          {isRunning ? <Pause className="mr-2" /> : <Play className="mr-2" />}
          {isRunning ? 'Pause' : 'Start'}
        </Button>
        <Button onClick={resetTimer} variant="outline" size="lg">
          <RotateCcw className="mr-2" /> Reset
        </Button>
      </div>

      {/* Settings (only visible when timer is not running) */}
      {!isRunning && (
        <div className="space-y-6 mt-6">
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label htmlFor="workMinutes">Work Duration (minutes)</Label>
            </div>
            <Input
              id="workMinutes"
              type="number"
              min="1"
              max="60"
              value={workMinutes}
              onChange={handleWorkMinutesChange}
            />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label htmlFor="breakMinutes">Break Duration (minutes)</Label>
            </div>
            <Input
              id="breakMinutes"
              type="number"
              min="1"
              max="30"
              value={breakMinutes}
              onChange={handleBreakMinutesChange}
            />
          </div>
        </div>
      )}
    </div>
  );
}