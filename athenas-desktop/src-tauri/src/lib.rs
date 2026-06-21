use std::sync::atomic::{AtomicBool, Ordering};

use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, RunEvent,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

static FORCE_EXIT: AtomicBool = AtomicBool::new(false);

#[tauri::command]
fn execute_local_command(program: String, args: Vec<String>) -> Result<String, String> {
    let allowed_programs = vec![
        "excel", "excel.exe",
        "calc", "calc.exe",
        "notepad", "notepad.exe",
        "winword", "winword.exe",
    ];

    let prog_lower = program.to_lowercase();
    if !allowed_programs.iter().any(|&p| prog_lower == p) {
        return Err("Programa não está na whitelist de segurança.".to_string());
    }

    use std::process::Command;
    let mut cmd = Command::new(&program);
    for arg in args {
        cmd.arg(arg);
    }

    match cmd.spawn() {
        Ok(_) => Ok(format!("Programa {} iniciado com sucesso.", program)),
        Err(e) => Err(format!("Erro ao iniciar programa: {}", e)),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .invoke_handler(tauri::generate_handler![execute_local_command])
        .setup(|app| {
            let open_item = MenuItem::with_id(app, "open", "Abrir assistente", true, None::<&str>)?;
            let nexus_item = MenuItem::with_id(app, "nexus", "Modo Nexus", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Sair", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open_item, &nexus_item, &quit_item])?;

            let _tray = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("Athenas")
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => show_main_window(app),
                    "nexus" => {
                        show_main_window(app);
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.eval("window.dispatchEvent(new CustomEvent('athenas-open-nexus'))");
                        }
                    }
                    "quit" => {
                        FORCE_EXIT.store(true, Ordering::SeqCst);
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.eval("window.dispatchEvent(new CustomEvent('athenas-quit'))");
                        }
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main_window(tray.app_handle());
                    }
                })
                .build(app)?;

            let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyA);
            app.global_shortcut().on_shortcut(shortcut, |app, _shortcut, event| {
                if event.state == ShortcutState::Pressed {
                    show_main_window(app);
                }
            })?;

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("failed to build Athenas Desktop")
        .run(|app, event| {
            match &event {
                RunEvent::ExitRequested { api, .. } => {
                    if !FORCE_EXIT.load(Ordering::SeqCst) {
                        api.prevent_exit();
                    }
                }
                RunEvent::WindowEvent {
                    label,
                    event: tauri::WindowEvent::CloseRequested { api, .. },
                    ..
                } if label == "main" => {
                    api.prevent_close();
                    if let Some(window) = app.get_webview_window("main") {
                        let _ = window.hide();
                    }
                }
                _ => {}
            }
        });
}

fn show_main_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
        let _ = window.eval("window.dispatchEvent(new CustomEvent('athenas-open-hud'))");
    }
}
