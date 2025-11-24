import { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Repeat, Shuffle, Heart, ListPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { useMusic } from '@/contexts/MusicContext';
import { toast } from '@/components/ui/use-toast';
import AudioVisualizer from '@/components/AudioVisualizer';
import CircularProgress from '@/components/CircularProgress';
import ParticleEffect from '@/components/ParticleEffect';
import VolumeMeters from '@/components/VolumeMeters';
import AudioDebugger from '@/components/AudioDebugger';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';

const MusicPlayer = () => {
  const { state, dispatch } = useMusic();
  const [volume, setVolume] = useState(state.volume);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isRepeat, setIsRepeat] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [showPlaylistDialog, setShowPlaylistDialog] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDescription, setNewPlaylistDescription] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [dragTime, setDragTime] = useState(0);

  const currentTrack = state.currentSong;
  const isPlaying = state.isPlaying;
  const currentTime = state.currentTime;

  const isLiked = currentTrack ? state.favoriteSongs.some(s => s.id === currentTrack.id) : false;

  useEffect(() => {
    setVolume(state.volume);
  }, [state.volume]);

  // Keep underlying audio element volume in sync with slider / state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const normalized = Math.min(Math.max(volume, 0), 100) / 100;
    audio.volume = normalized;
  }, [volume]);

// Sync current track change to audio element (but do NOT reset on pause/play)
useEffect(() => {
  const audio = audioRef.current;
  if (!audio || !currentTrack) return;

  const src = currentTrack.audioUrl;
  if (!src) {
    // If no audio URL, do not try to play
    return;
  }

  // Ensure CORS/preload attributes are set before assigning src
  audio.crossOrigin = 'anonymous';
  audio.preload = 'auto';

  // If the audio element is already pointing at this src, do not
  // reinitialize it. This prevents unintended restarts when other
  // state changes cause this effect to re-run.
  const currentSrc = audio.currentSrc || audio.src;
  if (currentSrc && (currentSrc === src || currentSrc.endsWith(src))) {
    return;
  }

  // When the *track* actually changes, start from the beginning
  audio.src = src;
  audio.currentTime = 0;
  audio.load();

  // Apply current volume to new source
  const normalized = Math.min(Math.max(volume, 0), 100) / 100;
  audio.volume = normalized;

  // Autoplay when ready if state says so
  const onCanPlay = () => {
    if (isPlaying) {
      void audio.play().catch((err) => {
        console.error('Audio play error', err);
      });
    }
  };

  audio.addEventListener('canplay', onCanPlay, { once: true });
  return () => {
    audio.removeEventListener('canplay', onCanPlay);
  };
}, [currentTrack]);

  // Sync play/pause state with audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack || !currentTrack.audioUrl) return;

    if (isPlaying) {
      void audio.play().catch((err) => {
        console.error('Audio play error', err);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, currentTrack]);

  // Attach audio event listeners for time updates and ended
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      // Avoid state churn while the user is dragging the thumb
      if (!isDragging) {
        dispatch({ type: 'UPDATE_TIME', payload: Math.floor(audio.currentTime) });
      }
    };

    const handleEnded = () => {
      if (isRepeat) {
        audio.currentTime = 0;
        void audio.play().catch(() => undefined);
      } else if (state.queue.length > 0) {
        dispatch({ type: 'NEXT_SONG' });
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [dispatch, isRepeat, state.queue.length]);

  const handlePlayPause = async () => {
    if (!currentTrack) return;
    
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      dispatch({ type: 'PAUSE' });
    } else {
      // Ensure we have a user interaction to resume audio context
      try {
        // This user gesture allows audio context to resume
        if (audio.paused) {
          await audio.play();
        }
      } catch (error) {
        console.error('Play error:', error);
      }
      dispatch({ type: 'RESUME' });
    }
  };

  const handleNext = () => {
    if (state.queue.length > 0) {
      dispatch({ type: 'NEXT_SONG' });
    }
  };

  const handlePrevious = () => {
    if (state.queue.length > 0) {
      dispatch({ type: 'PREVIOUS_SONG' });
    }
  };

  const handleLike = () => {
    if (!currentTrack) return;
    if (isLiked) {
      dispatch({ type: 'REMOVE_FROM_FAVORITES', payload: currentTrack.id });
    } else {
      dispatch({ type: 'ADD_TO_FAVORITES', payload: currentTrack });
    }
  };

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    setVolume(newVolume);
    dispatch({ type: 'SET_VOLUME', payload: newVolume });
  };

  // Handle seek bar drag (visual update only)
  const handleTimeChange = (value: number[]) => {
    if (!currentTrack) return;
    setIsDragging(true);
    const clamped = Math.max(0, Math.min(value[0], currentTrack.duration));
    setDragTime(clamped);
  };

  // Handle seek bar release (actual seek)
  const handleTimeCommit = (value: number[]) => {
    if (!currentTrack) return;
    const clamped = Math.max(0, Math.min(value[0], currentTrack.duration));
    
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = clamped;
    }
    dispatch({ type: 'UPDATE_TIME', payload: clamped });
    setIsDragging(false);
  };

  const handleCreatePlaylist = () => {
    const name = newPlaylistName.trim();
    if (!name) return;

    dispatch({
      type: 'CREATE_PLAYLIST',
      payload: { name, description: newPlaylistDescription },
    });

    toast({
      title: 'Playlist created',
      description: `"${name}" has been added to your library.`,
    });

    setNewPlaylistName('');
    setNewPlaylistDescription('');
  };

  const handleAddToPlaylist = (playlistId: string) => {
    if (!currentTrack) return;

    dispatch({
      type: 'ADD_TO_PLAYLIST',
      payload: { playlistId, song: currentTrack },
    });

    const playlist = state.playlists.find((pl) => pl.id === playlistId);
    if (playlist) {
      toast({
        title: 'Added to playlist',
        description: `"${currentTrack.title}" was added to ${playlist.name}.`,
      });
    }

    setShowPlaylistDialog(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const shuffleQueue = () => {
    if (!currentTrack || state.allSongs.length === 0) return;

    const others = state.allSongs.filter((song) => song.id !== currentTrack.id);
    const shuffled = [...others];

    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    dispatch({ type: 'SET_QUEUE', payload: [currentTrack, ...shuffled] });
  };

  const resetQueue = () => {
    if (state.allSongs.length === 0) return;

    if (!currentTrack) {
      dispatch({ type: 'SET_QUEUE', payload: state.allSongs });
      return;
    }

    const others = state.allSongs.filter((song) => song.id !== currentTrack.id);
    dispatch({ type: 'SET_QUEUE', payload: [currentTrack, ...others] });
  };

  const toggleShuffle = () => {
    if (state.allSongs.length === 0) return;

    setIsShuffle((prev) => {
      const next = !prev;
      if (next) {
        shuffleQueue();
      } else {
        resetQueue();
      }
      return next;
    });
  };

  if (!currentTrack) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-50">
        {/* Hidden audio element */}
        <audio ref={audioRef} style={{ display: 'none' }} />
        <div className="glass-strong border-t border-white/10 backdrop-blur-2xl px-6 py-4">
          <div className="text-center text-muted-foreground font-electrolize">
            Select a song to begin your 3D audio journey
          </div>
        </div>
      </div>
    );
  }

  const displayTime = isDragging ? dragTime : currentTime;
  const progress = currentTrack.duration > 0 ? displayTime / currentTrack.duration : 0;

  return (
    <>
      {/* Developer Debug Panel - Toggle with Ctrl+Space */}
      {currentTrack && <AudioDebugger audioRef={audioRef} currentTrack={currentTrack} isPlaying={isPlaying} />}
      
      <div className="fixed bottom-0 left-0 right-0 z-50">
        {/* Hidden audio element backing the player */}
        <audio ref={audioRef} crossOrigin="anonymous" preload="auto" style={{ display: 'none' }} />
      <div className="glass-strong border-t border-white/10 backdrop-blur-2xl relative overflow-hidden">
        {/* Particle Background Effect */}
        <ParticleEffect isPlaying={isPlaying} />
        
        {/* Animated gradient background */}
        <div 
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            background: isPlaying 
              ? 'radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.3), rgba(236, 72, 153, 0.2), transparent)'
              : 'transparent',
            transition: 'background 2s ease-in-out',
          }}
        />

        {/* Progress bar */}
        <div className="px-6 pt-2 relative z-10">
          <Slider
            value={[displayTime]}
            max={currentTrack.duration}
            step={1}
            onValueChange={handleTimeChange}
            onValueCommit={handleTimeCommit}
            className="cursor-pointer hover:scale-y-110 transition-transform"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span className="font-mono">{formatTime(displayTime)}</span>
            <span className="font-mono">{formatTime(currentTrack.duration)}</span>
          </div>
        </div>

        <div className="px-6 py-4 flex items-center justify-between gap-6 relative z-10">
          {/* Track info */}
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="relative group">
              <CircularProgress progress={progress} size={80} strokeWidth={3}>
                {isPlaying ? (
                  <AudioVisualizer audioElement={audioRef.current} isPlaying={isPlaying} size={64} />
                ) : (
                  <div 
                    className="w-16 h-16 rounded-full overflow-hidden relative transition-transform duration-300 group-hover:scale-105"
                    style={{
                      animation: isPlaying ? 'spin 20s linear infinite' : 'none',
                    }}
                  >
                    {currentTrack.thumbnail ? (
                      <img 
                        src={currentTrack.thumbnail} 
                        alt={currentTrack.title} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary via-secondary to-accent" />
                    )}
                  </div>
                )}
              </CircularProgress>
              {isPlaying && (
                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/50 animate-pulse">
                  <div className="w-2 h-2 rounded-full bg-white" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-lg truncate font-orbitron">{currentTrack.title}</h3>
              <p className="text-sm text-muted-foreground truncate font-electrolize">{currentTrack.artist}</p>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleLike}
              className="shrink-0 hover:scale-110 transition-transform duration-200"
            >
              <Heart className={`w-5 h-5 transition-all ${isLiked ? 'fill-primary text-primary scale-110' : 'hover:text-primary'}`} />
            </Button>

            <Dialog open={showPlaylistDialog} onOpenChange={setShowPlaylistDialog}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="shrink-0 hover:scale-110 transition-transform duration-200">
                  <ListPlus className="w-5 h-5 hover:text-primary" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Add to Playlist</DialogTitle>
                  <DialogDescription>
                    Add "{currentTrack.title}" to a playlist or create a new one
                  </DialogDescription>
                </DialogHeader>

                <ScrollArea className="max-h-[300px] pr-4">
                  <div className="space-y-2">
                    {state.playlists.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No playlists yet. Create one below!
                      </p>
                    ) : (
                      state.playlists.map((playlist) => (
                        <button
                          key={playlist.id}
                          onClick={() => handleAddToPlaylist(playlist.id)}
                          className="w-full p-3 rounded-lg glass hover:glass-strong transition-all text-left"
                        >
                          <div className="font-semibold font-orbitron">{playlist.name}</div>
                          <div className="text-sm text-muted-foreground font-electrolize">
                            {playlist.songs.length} songs
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </ScrollArea>

                <div className="space-y-4 pt-4 border-t">
                  <h4 className="font-semibold font-orbitron">Create New Playlist</h4>
                  <div className="space-y-2">
                    <Label htmlFor="playlist-name">Playlist Name</Label>
                    <Input
                      id="playlist-name"
                      placeholder="My Awesome Playlist"
                      value={newPlaylistName}
                      onChange={(e) => setNewPlaylistName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="playlist-description">Description (optional)</Label>
                    <Input
                      id="playlist-description"
                      placeholder="Songs that make me feel..."
                      value={newPlaylistDescription}
                      onChange={(e) => setNewPlaylistDescription(e.target.value)}
                    />
                  </div>
                  <Button
                    onClick={handleCreatePlaylist}
                    className="w-full"
                    disabled={!newPlaylistName.trim()}
                  >
                    Create Playlist
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Controls */}
          <div className="flex flex-col items-center gap-2 flex-1">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleShuffle}
                className={`transition-all duration-200 hover:scale-110 ${isShuffle ? 'text-primary glow-primary' : 'hover:text-primary'}`}
              >
                <Shuffle className="w-4 h-4" />
              </Button>

              <Button 
                variant="ghost" 
                size="icon" 
                onClick={handlePrevious}
                className="hover:scale-110 hover:text-primary transition-all duration-200"
              >
                <SkipBack className="w-5 h-5" />
              </Button>

              <Button
                size="icon"
                onClick={handlePlayPause}
                className="h-12 w-12 rounded-full bg-gradient-to-r from-primary via-secondary to-accent hover:scale-125 active:scale-95 transition-all duration-300 shadow-lg shadow-primary/50 hover:shadow-primary/70"
                style={{
                  animation: isPlaying ? 'pulse 2s ease-in-out infinite' : 'none',
                }}
              >
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
              </Button>

              <Button 
                variant="ghost" 
                size="icon" 
                onClick={handleNext}
                className="hover:scale-110 hover:text-primary transition-all duration-200"
              >
                <SkipForward className="w-5 h-5" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsRepeat(!isRepeat)}
                className={`transition-all duration-200 hover:scale-110 ${isRepeat ? 'text-primary glow-primary' : 'hover:text-primary'}`}
              >
                <Repeat className="w-4 h-4" />
              </Button>
            </div>

            {/* 3D Audio Indicator */}
            <div className="flex items-center gap-2 text-xs">
              <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              <span className="text-gradient font-semibold">3D SPATIAL AUDIO</span>
            </div>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-4 flex-1 justify-end">
            <div className="flex flex-col items-stretch gap-1 w-40">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Volume2 
                    className={`w-5 h-5 transition-all ${
                      volume > 85 ? 'text-red-500' : volume > 60 ? 'text-yellow-500' : 'text-green-500'
                    }`}
                    style={{
                      filter: isPlaying ? 'drop-shadow(0 0 4px currentColor)' : 'none',
                    }}
                  />
                </div>
                <Slider
                  value={[volume]}
                  max={100}
                  step={1}
                  onValueChange={handleVolumeChange}
                  className="cursor-pointer flex-1 hover:scale-y-110 transition-transform"
                />
                <VolumeMeters volume={volume} isPlaying={isPlaying} />
              </div>
              <span className="text-[10px] text-muted-foreground font-electrolize text-right">
                Recommended: 70–80 for best 3D clarity & comfort
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default MusicPlayer;
