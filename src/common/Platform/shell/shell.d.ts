type WindowVisibility = {
    visible: boolean;
    visibility: number;
    isFullscreen: boolean;
};

type WindowState = {
    state: number;
};

type MediaStatus = {
    paused: boolean;
};

interface Shell {
    active: boolean,
    capabilities: ShellCapabilities,
    state: ShellState,
    on: (name: string, listener: (arg: any) => void) => void;
    off: (name: string, listener: (arg: any) => void) => void;
    send: (method: string, ...args: (string | number | boolean | object)[]) => void;
}

type ShellCapabilities = {
    gpuVideoProcessing: boolean;
    nativeAssSubtitles: boolean;
    cacheDirectoryPicker: boolean;
    nativeInterfaceScale: boolean;
    mpvConfig: boolean;
    audioPassthrough: boolean;
    pictureInPicture: boolean;
    // The app updates itself and can be asked to look for a new version.
    appUpdates: boolean;
    // The app announces new episodes of the shows it is told about.
    episodeAlerts: boolean;
};

type ShellState = {
    initialized: boolean;
    version: string | null;
    streamingServerUrl: string | null;
    mpvConfig: string | null;
    windowClosed: boolean;
    windowHidden: boolean;
};
