#import <AppKit/AppKit.h>
#import <QuartzCore/QuartzCore.h>
#include <math.h>

@interface startupWindow : NSObject <NSWindowDelegate>
@property(nonatomic, strong) NSWindow *window;
@property(nonatomic) uint32_t width;
@property(nonatomic) uint32_t height;
@property(nonatomic) BOOL didShow;
@property(nonatomic) BOOL isClosed;
@end

@implementation startupWindow
- (void)windowWillClose:(NSNotification *)notification {
    (void)notification;
    self.isClosed = YES;
}
@end

static void onMain(void (^action)(void)) {
    // Electrobun 的 Bun 在工作线程，AppKit 事件循环由宿主主线程持有。
    void (^run)(void) = ^{ @autoreleasepool { action(); } };
    if ([NSThread isMainThread]) run();
    else dispatch_sync(dispatch_get_main_queue(), run);
}

#ifdef WOVEN_MAC
// 使用应用包自己的图标，避免把品牌素材编进共享启动库。
static void addWovenMark(CALayer *root, CGFloat scale, BOOL light) {
    CALayer *card = [CALayer layer];
    card.frame = CGRectMake(50, 30, 300, 100);
    card.cornerRadius = 24;
    card.backgroundColor = [NSColor colorWithWhite:light ? 0.99 : 0.105 alpha:0.98].CGColor;
    card.borderWidth = 1.0 / scale;
    card.borderColor = [NSColor colorWithWhite:light ? 0.0 : 1.0 alpha:0.15].CGColor;
    card.shadowColor = NSColor.blackColor.CGColor;
    card.shadowOpacity = 0.2;
    card.shadowOffset = CGSizeMake(0, -4);
    card.shadowRadius = 14;
    [root addSublayer:card];

    // 独立的 ICNS 按文件读取，避免 CoreUI 按名称查找资源目录。
    NSURL *iconUrl = [NSBundle.mainBundle URLForResource:@"AppIcon" withExtension:@"icns"];
    NSImage *icon = iconUrl ? [[NSImage alloc] initWithContentsOfURL:iconUrl] : nil;
    if (!icon) icon = NSApp.applicationIconImage;
    CALayer *mark = [CALayer layer];
    mark.contents = (__bridge id)[icon CGImageForProposedRect:NULL context:nil hints:nil];
    mark.frame = CGRectMake(35, 16, 68, 68);
    [card addSublayer:mark];
    CATextLayer *title = [CATextLayer layer];
    title.contentsScale = scale;
    title.frame = CGRectMake(120, 29, 162, 45);
    title.string = [[NSAttributedString alloc] initWithString:NSBundle.mainBundle.infoDictionary[@"CFBundleName"] attributes:@{
        NSFontAttributeName: [NSFont systemFontOfSize:35 weight:NSFontWeightSemibold],
        NSForegroundColorAttributeName: [NSColor colorWithWhite:light ? 0.105 : 0.97 alpha:1]
    }];
    [card addSublayer:title];
    if (NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion) return;
    CABasicAnimation *pulse = [CABasicAnimation animationWithKeyPath:@"opacity"];
    pulse.fromValue = @1;
    pulse.toValue = @0.67;
    pulse.autoreverses = YES;
    pulse.duration = 0.85;
    pulse.repeatCount = HUGE_VALF;
    [mark addAnimation:pulse forKey:@"loading"];
}
#endif

void *createNativeSplash(uint32_t *size) {
    if (!size) return NULL;
    __block void *handle = NULL;
    onMain(^{
        NSScreen *screen = NSScreen.mainScreen;
        if (!screen) return;
        // 显示 Dock 图标；Dock 的“退出”沿用 Electrobun 的 NSApplication delegate。
        [NSApp setActivationPolicy:NSApplicationActivationPolicyRegular];
        startupWindow *state = [startupWindow new];
        state.width = (uint32_t)llround(400 * screen.backingScaleFactor);
        state.height = (uint32_t)llround(160 * screen.backingScaleFactor);
        if (!state.width || !state.height || state.width > 4096 || state.height > 4096) return;
        state.window = [[NSWindow alloc] initWithContentRect:NSMakeRect(0, 0, 400, 160)
            styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:NO];
        if (!state.window) return;
        state.window.releasedWhenClosed = NO;
        state.window.delegate = state;
        state.window.backgroundColor = NSColor.clearColor;
        state.window.opaque = NO;
        state.window.hasShadow = NO;
        // 无标题栏，按住 Logo 及其光晕拖动。
        state.window.movableByWindowBackground = YES;
        state.window.level = NSFloatingWindowLevel;
        state.window.collectionBehavior = NSWindowCollectionBehaviorTransient | NSWindowCollectionBehaviorMoveToActiveSpace;
        // 先指定 layer 再启用，使用 layer-hosting，避免 AppKit 的空白重绘覆盖动画。
        state.window.contentView.layer = [CALayer layer];
        state.window.contentView.wantsLayer = YES;
        state.window.contentView.layer.opaque = NO;
        state.window.contentView.layer.contentsScale = screen.backingScaleFactor;
        NSRect screenFrame = screen.visibleFrame;
        [state.window setFrameOrigin:NSMakePoint(NSMidX(screenFrame) - 200, NSMidY(screenFrame) - 80)];
        size[0] = state.width;
        size[1] = state.height;
        // 浅色外观时播放黑色主体那一套；读屏幕内容判断明暗需要录屏权限，这里不读。
        NSAppearanceName appearance = [NSApp.effectiveAppearance bestMatchFromAppearancesWithNames:@[NSAppearanceNameAqua, NSAppearanceNameDarkAqua]];
        size[2] = [appearance isEqualToString:NSAppearanceNameAqua] ? 1 : 0;
#ifdef WOVEN_MAC
        addWovenMark(state.window.contentView.layer, screen.backingScaleFactor, size[2] == 1);
#endif
        handle = (__bridge_retained void *)state;
    });
    return handle;
}

int32_t presentNativeSplash(void *handle, const uint8_t *pixels) {
    if (!handle || !pixels) return -1;
    __block int32_t result = -1;
    onMain(^{
        startupWindow *state = (__bridge startupWindow *)handle;
        if (state.isClosed) { result = 1; return; }
        // Core Animation 会异步合成；快照拥有像素，避免 Bun 绘制下一帧时改写当前帧。
        CFDataRef data = CFDataCreate(kCFAllocatorDefault, pixels, (CFIndex)state.width * state.height * 4);
        CGDataProviderRef provider = data ? CGDataProviderCreateWithCFData(data) : NULL;
        CGColorSpaceRef colorSpace = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
        CGImageRef image = provider && colorSpace ? CGImageCreate(state.width, state.height, 8, 32, state.width * 4,
            colorSpace, kCGBitmapByteOrder32Little | kCGImageAlphaPremultipliedFirst, provider, NULL, false, kCGRenderingIntentDefault) : NULL;
        if (image) {
            [CATransaction begin];
            [CATransaction setDisableActions:YES];
            state.window.contentView.layer.contents = (__bridge id)image;
            [CATransaction commit];
            if (!state.didShow) {
                [state.window orderFrontRegardless];
                state.didShow = YES;
            }
            [CATransaction flush];
            result = 0;
        }
        if (image) CGImageRelease(image);
        if (colorSpace) CGColorSpaceRelease(colorSpace);
        if (provider) CGDataProviderRelease(provider);
        if (data) CFRelease(data);
    });
    return result;
}

void closeNativeSplash(void *handle) {
    if (!handle) return;
    onMain(^{
        startupWindow *state = CFBridgingRelease(handle);
        state.window.delegate = nil;
        state.window.contentView.layer.contents = nil;
        [state.window close];
    });
}
