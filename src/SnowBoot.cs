// Luna SnowBoot. A one-shot launcher. No login registration, polling service or tray.
using System;
using System.IO;
using System.Diagnostics;
using System.Threading;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Threading;
using System.Windows.Automation;
using System.Collections.Generic;
class SnowBoot {
    // Read Windows' registered app list. Never launch a shortcut chosen by name alone.
    static string FindChatGPT(){
        dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application",true));
        dynamic apps=shell.NameSpace("shell:AppsFolder");
        if(apps==null)return null;
        string result=null;
        foreach(dynamic entry in apps.Items()){
            try{
                string label=((string)entry.Name??"").Trim();
                if(!String.Equals(label,"ChatGPT",StringComparison.OrdinalIgnoreCase) &&
                   !String.Equals(label,"ChatGPT Desktop",StringComparison.OrdinalIgnoreCase))continue;
                string id=(string)entry.Path;
                if(id==null || !System.Text.RegularExpressions.Regex.IsMatch(id,
                    @"\AOpenAI\.[A-Za-z0-9.-]+_2p2nqsd0c76g0![A-Za-z0-9.-]+\z",
                    System.Text.RegularExpressions.RegexOptions.IgnoreCase |
                    System.Text.RegularExpressions.RegexOptions.CultureInvariant))continue;
                if(result!=null && result!=id)throw new InvalidOperationException("检测到多个 ChatGPT 应用，请先确认安装版本。");
                result=id;
            }catch(COMException){continue;}
        }
        return result;
    }
    static readonly string home=AppDomain.CurrentDomain.BaseDirectory;
    static readonly int session=Process.GetCurrentProcess().SessionId;
    static readonly Stopwatch clock=Stopwatch.StartNew();
    static string FileAt(string file){return Path.Combine(home,"media",file);}
    [StructLayout(LayoutKind.Sequential)] public struct Box {public int x,y,r,b;public int Width{get{return r-x;}}public int Height{get{return b-y;}}}
    [StructLayout(LayoutKind.Sequential)] struct XY{public int x,y;}
    delegate bool Callback(IntPtr w,IntPtr data);
    [DllImport("user32.dll")] static extern bool EnumWindows(Callback cb,IntPtr p);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr w,out int id);
    [DllImport("user32.dll")] static extern bool IsWindow(IntPtr w);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr w);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr w);
    [DllImport("user32.dll")] static extern bool IsHungAppWindow(IntPtr w);
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr w,out Box box);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr w,out Box box);
    [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr w,ref XY pt);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr w,int index);
    [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr w,int index,int value);
    [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr w,uint key,byte alpha,uint flags);
    [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr w);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr w,IntPtr after,int x,int y,int width,int height,uint flags);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr w,int attr,out int data,int size);
    [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr w,uint type);
    static HashSet<int> Running(){
        var ids=new HashSet<int>();
        foreach(var p in Process.GetProcessesByName("ChatGPT"))using(p){
            try{if(p.SessionId==session&&!p.HasExited)ids.Add(p.Id);}catch(InvalidOperationException){}
        }
        return ids;
    }
    static void Launch(string appId){
        var explorer=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows),"explorer.exe");
        using(Process.Start(new ProcessStartInfo(explorer,@"shell:AppsFolder\"+appId){UseShellExecute=false})){}
    }
    static bool Area(IntPtr w,out Box box){
        box=new Box();XY pt=new XY();Box frame;
        if(!GetClientRect(w,out box)||!ClientToScreen(w,ref pt)||!GetWindowRect(w,out frame))return false;
        box.x+=pt.x;box.r+=pt.x; box.y+=pt.y;box.b+=pt.y;
        // Electron commonly draws the caption inside the client area. Keep that strip draggable.
        int cap=32;
        try{cap=(int)Math.Round(32.0*GetDpiForWindow(w)/96.0);}catch(EntryPointNotFoundException){}
        if(pt.y-frame.y<cap*.65)box.y+=cap;
        return box.Width>0&&box.Height>0;
    }
    static IntPtr MainWindow(HashSet<int> ids){
        IntPtr best=IntPtr.Zero; long largest=0;
        if(ids.Count==0)return best;
        EnumWindows(delegate(IntPtr w,IntPtr data){
            int id,cloaked;GetWindowThreadProcessId(w,out id);
            if(!ids.Contains(id)||!IsWindowVisible(w)||IsIconic(w)||GetWindow(w,4)!=IntPtr.Zero)return true;
            if((GetWindowLong(w,-20)&0x80)!=0)return true;
            if(DwmGetWindowAttribute(w,14,out cloaked,4)==0&&cloaked!=0)return true;
            Box b;if(!Area(w,out b)||b.Width<420||b.Height<300)return true;
            long area=(long)b.Width*b.Height;
            if(area>largest){best=w;largest=area;}return true;
        },IntPtr.Zero);
        return best;
    }
    // Structural test only. Never access text, names, screenshots, document values or chat history.
    static bool ReadyStructure(IntPtr w){
        var root=AutomationElement.FromHandle(w);
        if(root==null)return false;
        var page=root.FindFirst(TreeScope.Descendants,new PropertyCondition(AutomationElement.ControlTypeProperty,ControlType.Document));
        if(page==null)return false;
        var edit=new PropertyCondition(AutomationElement.ControlTypeProperty,ControlType.Edit);
        var button=new PropertyCondition(AutomationElement.ControlTypeProperty,ControlType.Button);
        var link=new PropertyCondition(AutomationElement.ControlTypeProperty,ControlType.Hyperlink);
        if(page.FindFirst(TreeScope.Descendants,edit)!=null)return true;
        var actions=page.FindAll(TreeScope.Descendants,new OrCondition(button,link));
        return actions.Count>=2;
    }
    static Application app;
    static Window player;
    static MediaElement media;
    static DispatcherTimer timer;
    static IntPtr target,hwnd;
    static int targetPid;
    static bool preview,started,waiting,opened,exiting;
    static volatile bool ready,quit;
    static long startAt,fadeAt,waitAt;
    static Box lastBox;
    static int loops;
    const int waitLimitMs=45000;
    static void Probe(){
        int good=0;
        while(!quit&&!ready){
            try{
                bool ok=IsWindowVisible(target)&&!IsHungAppWindow(target)&&ReadyStructure(target);
                good=ok?good+1:0;
                if(good>=2){ready=true;return;}
            }catch(Exception){good=0;}
            Thread.Sleep(420);
        }
    }
    static void Exit(int code){
        if(quit)return;
        quit=true;if(timer!=null)timer.Stop();
        if(media!=null)media.Close();
        app.Shutdown(code);
    }
    static void Reveal(){
        if(exiting||quit)return;
        exiting=true;fadeAt=clock.ElapsedMilliseconds;
        SetWindowLong(hwnd,-20,GetWindowLong(hwnd,-20)|0x80000);
        SetLayeredWindowAttributes(hwnd,0,255,2);
    }
    static bool CanReveal(){return ready&&(preview||!IsHungAppWindow(target));}
    static void Completed(){
        if(quit||exiting)return;
        if(CanReveal()){Reveal();return;}
        if(!waiting){
            waiting=true;waitAt=clock.ElapsedMilliseconds;
            media.IsMuted=true;media.Close();media.Source=new Uri(FileAt("Wait.mp4"));media.Play();
        } else {loops++;media.Position=TimeSpan.Zero;media.Play();}
    }
    static bool Align(){
        Box rect;
        if(!Area(target,out rect))return false;
        if(!rect.Equals(lastBox)){
            if(!SetWindowPos(hwnd,IntPtr.Zero,rect.x,rect.y,rect.Width,rect.Height,0x14))return false;
            lastBox=rect;
        }
        return true;
    }
    static void StartPlayer(){
        started=true;startAt=clock.ElapsedMilliseconds;
        var panel=new Grid {Background=new SolidColorBrush(Color.FromRgb(2,7,19))};
        var poster=new Image{Source=new BitmapImage(new Uri(FileAt("Wait.jpg"))),Stretch=Stretch.Uniform,Visibility=Visibility.Hidden};
        panel.Children.Add(poster);
        media=new MediaElement{Stretch=Stretch.Uniform,LoadedBehavior=MediaState.Manual,UnloadedBehavior=MediaState.Close,
            Volume=.5,IsMuted=false};
        panel.Children.Add(media);
        var skip=new TextBlock{Text="跳过  Esc",Foreground=Brushes.White,Background=new SolidColorBrush(Color.FromArgb(155,3,14,37)),
            Margin=new Thickness(0,12,16,0),Padding=new Thickness(9,4,9,4),FontSize=12,
            HorizontalAlignment=HorizontalAlignment.Right,VerticalAlignment=VerticalAlignment.Top,Cursor=Cursors.Hand,Visibility=Visibility.Hidden};
        panel.Children.Add(skip);
        var hintTimer=new DispatcherTimer{Interval=TimeSpan.FromSeconds(1.6)};
        hintTimer.Tick+=(s,e)=>{hintTimer.Stop();skip.Visibility=Visibility.Hidden;};
        panel.MouseMove+=(s,e)=>{skip.Visibility=Visibility.Visible;hintTimer.Stop();hintTimer.Start();};
        bool activate=preview||GetForegroundWindow()==target;
        player=new Window{Title="ChatGPT · 雪晶",ShowInTaskbar=preview,WindowStyle=preview?WindowStyle.SingleBorderWindow:WindowStyle.None,
            ResizeMode=preview?ResizeMode.CanResize:ResizeMode.NoResize,Content=panel,Background=Brushes.Black,
            ShowActivated=activate,Topmost=false,WindowStartupLocation=preview?WindowStartupLocation.CenterScreen:WindowStartupLocation.Manual,
            Width=preview?Math.Min(1024,SystemParameters.WorkArea.Width*.78):160,
            Height=preview?Math.Min(610,SystemParameters.WorkArea.Height*.8):100};
        if(!preview){
            var wrap=new WindowInteropHelper(player);wrap.Owner=target;hwnd=wrap.EnsureHandle();
            if(!Align()){Exit(8);return;}
        }
        player.Closed+=(s,e)=>{hintTimer.Stop();Exit(0);};
        player.KeyDown+=(s,e)=>{if(e.Key==Key.Escape||e.Key==Key.Space)Exit(0);else if(e.Key==Key.M&&!waiting)media.IsMuted=!media.IsMuted;};
        panel.MouseLeftButtonDown+=(s,e)=>Exit(0);
        media.MediaOpened+=(s,e)=>{opened=true;};
        media.MediaEnded+=(s,e)=>{poster.Visibility=Visibility.Visible;Completed();};
        media.MediaFailed+=(s,e)=>{
            Exit(4);
            if(preview)MessageBox.Show("无法播放视频，请检查 media 文件夹和 Windows H.264/AAC 播放支持。","ChatGPT · 雪晶");
        };
        player.Show();
        hwnd=new WindowInteropHelper(player).Handle;
        if(!preview){
            lastBox=new Box();if(!Align()){Exit(8);return;}
            GetWindowThreadProcessId(target,out targetPid);
            var probe=new Thread(Probe){IsBackground=true};
            probe.SetApartmentState(ApartmentState.MTA);probe.Start();
        }
        media.Source=new Uri(FileAt("Intro.mp4"));media.Play();
        timer.Interval=TimeSpan.FromMilliseconds(20);
    }
    static void Tick(){
        if(quit)return;
        long now=clock.ElapsedMilliseconds;
        if(!started){
            if(now>30000){Exit(5);return;}
            if(!preview){target=MainWindow(Running());if(target==IntPtr.Zero)return;}
            StartPlayer();return;
        }
        if(!preview){
            int pid;GetWindowThreadProcessId(target,out pid);
            if(pid!=targetPid||!IsWindow(target)||!IsWindowVisible(target)||IsIconic(target)||!Align()){Exit(0);return;}
        }
        if(exiting){
            double k=(now-fadeAt)/320.0;
            if(k>=1){Exit(0);return;}
            SetLayeredWindowAttributes(hwnd,0,(byte)(255*(1-k*k*(3-2*k))),2);return;
        }
        if(preview&&now-startAt>10000)ready=true;
        if(waiting&&(CanReveal()||now-startAt>waitLimitMs)){Reveal();return;}
        if(!waiting&&now-startAt>(opened?16000:8000)){Exit(3);return;}
    }
    [STAThread] static int Main(string[] args){
        preview=Array.IndexOf(args,"--preview")>=0;
        if(Array.IndexOf(args,"--detect")>=0){
            try{return FindChatGPT()==null?2:0;}catch{return 9;}
        }
        bool fresh;
        using(var one=new Mutex(true,preview?@"Local\LunaSnowPreview":@"Local\LunaSnowBoot",out fresh)){
            if(!fresh)return 0;
            bool running=Running().Count>0;
            if(Array.IndexOf(args,"--check")>=0)return running?10:11;
            if(!preview){
                try{
                    string id=FindChatGPT();
                    if(id==null){
                        MessageBox.Show("未找到受支持的 ChatGPT Windows 应用。请确认已安装 Microsoft Store 桌面版，可在开始菜单中找到 ChatGPT。可使用 SnowBoot.exe --preview 单独预览。","ChatGPT · 雪晶");
                        return 2;
                    }
                    Launch(id);
                }catch(Exception e){MessageBox.Show(e.Message,"ChatGPT · 雪晶");return 9;}
                if(running)return 0;
            }
            foreach(var name in new[]{"Intro.mp4","Wait.mp4","Wait.jpg"})if(!File.Exists(FileAt(name))){
                MessageBox.Show("缺少 media\\"+name+"。请完整解压 ZIP，并保留 SnowBoot.exe 旁边的 media 文件夹。","ChatGPT · 雪晶");
                return 6;
            }
            app=new Application{ShutdownMode=ShutdownMode.OnExplicitShutdown};
            app.DispatcherUnhandledException+=(s,e)=>{e.Handled=true;Exit(12);};
            app.Startup+=(s,e)=>{
                timer=new DispatcherTimer{Interval=TimeSpan.FromMilliseconds(65)};
                timer.Tick+=(x,y)=>Tick();timer.Start();
            };
            return app.Run();
        }
    }
}
