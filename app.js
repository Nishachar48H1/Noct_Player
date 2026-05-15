document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const videoPlayer = document.getElementById('videoPlayer');
    const placeholder = document.getElementById('placeholder');
    const fileInput = document.getElementById('fileInput');
    const openMediaBtn = document.getElementById('openMediaBtn');
    
    // Controls
    const playPauseBtn = document.getElementById('playPauseBtn');
    const playIcon = document.getElementById('playIcon');
    const stopBtn = document.getElementById('stopBtn');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    // Timeline
    const seekBar = document.getElementById('seekBar');
    const currentTimeEl = document.getElementById('currentTime');
    const durationEl = document.getElementById('duration');
    
    // Volume & Fullscreen
    const muteBtn = document.getElementById('muteBtn');
    const volumeIcon = document.getElementById('volumeIcon');
    const volumeSlider = document.getElementById('volumeSlider');
    const fullscreenBtn = document.getElementById('fullscreenBtn');
    const fullscreenIcon = document.getElementById('fullscreenIcon');
    const appContainer = document.querySelector('.app-container');
    
    // Playlist
    const togglePlaylistBtn = document.getElementById('togglePlaylistBtn');
    const playlistPanel = document.getElementById('playlistPanel');
    const playlistItemsContainer = document.getElementById('playlistItems');
    const clearPlaylistBtn = document.getElementById('clearPlaylistBtn');

    // State
    let playlist = [];
    let currentTrackIndex = -1;
    let isFullscreen = false;
    let idleTimer;

    // File Handling
    openMediaBtn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
        let files = Array.from(e.target.files);
        if (files.length === 0) return;

        // Sort files alphabetically and numerically so episodes stay in sequence
        files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

        files.forEach(file => {
            playlist.push({
                file: file,
                url: URL.createObjectURL(file),
                name: file.name
            });
        });

        renderPlaylist();
        
        // If nothing is playing, play the first newly added track
        if (currentTrackIndex === -1 || videoPlayer.paused) {
            playTrack(playlist.length - files.length);
        }
        
        // Clear input to allow re-selecting the same files if needed
        fileInput.value = '';
    });

    // Playlist Logic
    function renderPlaylist() {
        playlistItemsContainer.innerHTML = '';
        playlist.forEach((track, index) => {
            const li = document.createElement('li');
            li.className = `playlist-item ${index === currentTrackIndex ? 'playing' : ''}`;
            
            // Choose icon based on type
            const icon = track.file.type.startsWith('audio') ? 'audiotrack' : 'movie';
            
            li.innerHTML = `<span class="material-symbols-outlined">${icon}</span> ${track.name}`;
            li.addEventListener('click', () => playTrack(index));
            playlistItemsContainer.appendChild(li);
        });
    }

    function playTrack(index) {
        if (index < 0 || index >= playlist.length) return;
        
        currentTrackIndex = index;
        const track = playlist[index];
        
        // Hide placeholder, show video
        placeholder.style.display = 'none';
        videoPlayer.style.display = 'block';
        
        videoPlayer.src = track.url;
        videoPlayer.play();
        renderPlaylist(); // Update active class
    }

    function playNext() {
        if (playlist.length === 0) return;
        let nextIndex = currentTrackIndex + 1;
        if (nextIndex >= playlist.length) nextIndex = 0; // Loop back
        playTrack(nextIndex);
    }

    function playPrev() {
        if (playlist.length === 0) return;
        let prevIndex = currentTrackIndex - 1;
        if (prevIndex < 0) prevIndex = playlist.length - 1; // Loop to end
        playTrack(prevIndex);
    }

    clearPlaylistBtn.addEventListener('click', () => {
        playlist.forEach(track => URL.revokeObjectURL(track.url));
        playlist = [];
        currentTrackIndex = -1;
        stopPlayback();
        renderPlaylist();
    });

    togglePlaylistBtn.addEventListener('click', () => {
        playlistPanel.classList.toggle('active');
    });

    // Media Controls Logic
    function togglePlayPause() {
        if (!videoPlayer.src) return;
        if (videoPlayer.paused) {
            videoPlayer.play();
        } else {
            videoPlayer.pause();
        }
    }

    function stopPlayback() {
        videoPlayer.pause();
        videoPlayer.currentTime = 0;
        videoPlayer.src = '';
        videoPlayer.style.display = 'none';
        placeholder.style.display = 'flex';
        currentTrackIndex = -1;
        renderPlaylist();
    }

    playPauseBtn.addEventListener('click', togglePlayPause);
    stopBtn.addEventListener('click', stopPlayback);
    nextBtn.addEventListener('click', playNext);
    prevBtn.addEventListener('click', playPrev);

    videoPlayer.addEventListener('play', () => {
        playIcon.textContent = 'pause';
    });

    videoPlayer.addEventListener('pause', () => {
        playIcon.textContent = 'play_arrow';
    });

    videoPlayer.addEventListener('ended', playNext);

    // Timeline Logic
    function formatTime(seconds) {
        if (isNaN(seconds)) return "00:00";
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        
        if (h > 0) {
            return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        }
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }

    videoPlayer.addEventListener('timeupdate', () => {
        const current = videoPlayer.currentTime;
        const duration = videoPlayer.duration;
        
        if (!isNaN(duration)) {
            seekBar.value = (current / duration) * 100;
            currentTimeEl.textContent = formatTime(current);
            durationEl.textContent = formatTime(duration);
        }
    });

    videoPlayer.addEventListener('loadedmetadata', () => {
        durationEl.textContent = formatTime(videoPlayer.duration);
    });

    seekBar.addEventListener('input', () => {
        const time = (seekBar.value / 100) * videoPlayer.duration;
        videoPlayer.currentTime = time;
    });

    // Volume Logic
    volumeSlider.addEventListener('input', (e) => {
        videoPlayer.volume = e.target.value;
        updateVolumeIcon(videoPlayer.volume);
        if (videoPlayer.volume > 0) videoPlayer.muted = false;
    });

    function updateVolumeIcon(vol) {
        if (vol === 0 || videoPlayer.muted) {
            volumeIcon.textContent = 'volume_off';
        } else if (vol < 0.5) {
            volumeIcon.textContent = 'volume_down';
        } else {
            volumeIcon.textContent = 'volume_up';
        }
    }

    muteBtn.addEventListener('click', () => {
        videoPlayer.muted = !videoPlayer.muted;
        if (videoPlayer.muted) {
            volumeIcon.textContent = 'volume_off';
            volumeSlider.value = 0;
        } else {
            videoPlayer.volume = videoPlayer.volume || 1; // Restore to 1 if it was 0
            volumeSlider.value = videoPlayer.volume;
            updateVolumeIcon(videoPlayer.volume);
        }
    });

    // Fullscreen Logic
    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            appContainer.requestFullscreen().catch(err => {
                console.error(`Error attempting to enable fullscreen: ${err.message}`);
            });
        } else {
            document.exitFullscreen();
        }
    }

    fullscreenBtn.addEventListener('click', toggleFullscreen);
    videoPlayer.addEventListener('dblclick', toggleFullscreen);

    document.addEventListener('fullscreenchange', () => {
        isFullscreen = !!document.fullscreenElement;
        if (isFullscreen) {
            appContainer.classList.add('fullscreen');
            fullscreenIcon.textContent = 'fullscreen_exit';
        } else {
            appContainer.classList.remove('fullscreen', 'idle');
            fullscreenIcon.textContent = 'fullscreen';
        }
    });

    // Hide controls when idle in fullscreen
    appContainer.addEventListener('mousemove', () => {
        if (!isFullscreen) return;
        
        appContainer.classList.remove('idle');
        appContainer.style.cursor = 'default';
        
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
            if (!videoPlayer.paused) {
                appContainer.classList.add('idle');
                appContainer.style.cursor = 'none';
            }
        }, 2500);
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
        // Ignore if focus is on an input field (if any were added later)
        if (document.activeElement.tagName === 'INPUT') return;

        switch(e.code) {
            case 'Space':
                e.preventDefault(); // Prevent page scrolling
                togglePlayPause();
                break;
            case 'KeyF':
                toggleFullscreen();
                break;
            case 'ArrowRight':
                if(videoPlayer.src) videoPlayer.currentTime = Math.min(videoPlayer.currentTime + 5, videoPlayer.duration);
                break;
            case 'ArrowLeft':
                if(videoPlayer.src) videoPlayer.currentTime = Math.max(videoPlayer.currentTime - 5, 0);
                break;
            case 'ArrowUp':
                e.preventDefault();
                videoPlayer.volume = Math.min(videoPlayer.volume + 0.1, 1);
                volumeSlider.value = videoPlayer.volume;
                updateVolumeIcon(videoPlayer.volume);
                break;
            case 'ArrowDown':
                e.preventDefault();
                videoPlayer.volume = Math.max(videoPlayer.volume - 0.1, 0);
                volumeSlider.value = videoPlayer.volume;
                updateVolumeIcon(videoPlayer.volume);
                break;
        }
    });
});
