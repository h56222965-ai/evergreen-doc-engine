import { Config } from '@remotion/cli/config';

// Optimized for headless Linux CPU runners (GitHub Actions ubuntu-latest)
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(90);
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer('swangle');
Config.setChromiumDisableWebSecurity(true);
Config.setMuted(false);
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
Config.setCrf(20);
// Limit audio cache to keep runner memory well within GitHub Actions 7GB-16GB limits
Config.setOffthreadVideoCacheSizeInBytes(512 * 1024 * 1024);
