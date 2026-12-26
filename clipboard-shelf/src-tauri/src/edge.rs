// Bismillah
//
// edge.rs - Copy Shelf
// THE PLACE OF THE WINDOW: the shelf stands at the right edge of the screen, from the top of the free area (under the
// menu bar of macOS) to its bottom (over the Dock, the task bar), while a person works in another program.
// "alwaysOnTop" of tauri.conf.json keeps it over the other windows.

use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize};

// Logical px between the window and the edges of the free area
const EDGE_SPACE: f64 = 8.0;

/// The window "main" goes to the right edge. A screen it can not measure leaves the window where the system put it.
pub fn stand_at_the_right_edge(app: &AppHandle) {
    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    let Ok(Some(monitor)) = window.current_monitor() else {
        return;
    };
    let Ok(size) = window.outer_size() else {
        return;
    };
    let area = monitor.work_area();
    let space = (EDGE_SPACE * monitor.scale_factor()).round() as i32;
    let (position, height) = place_at_the_right(area.position, area.size, size, space);
    let _ = window.set_size(PhysicalSize::new(size.width, height));
    let _ = window.set_position(position);
}

/// The place and the height of a window of `size` at the right of a free area
fn place_at_the_right(
    area_position: PhysicalPosition<i32>,
    area_size: PhysicalSize<u32>,
    size: PhysicalSize<u32>,
    space: i32,
) -> (PhysicalPosition<i32>, u32) {
    let free_height = (area_size.height as i32 - space * 2).max(1) as u32;
    let height = size.height.min(free_height);
    let left = area_position.x + area_size.width as i32 - size.width as i32 - space;
    let top = area_position.y + space;
    (PhysicalPosition::new(left, top), height)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_window_stands_at_the_right_under_the_menu_bar() {
        let area_position = PhysicalPosition::new(0, 50);
        let area_size = PhysicalSize::new(2880, 1700);
        let (position, height) =
            place_at_the_right(area_position, area_size, PhysicalSize::new(680, 1520), 16);
        assert_eq!(position, PhysicalPosition::new(2880 - 680 - 16, 66));
        assert_eq!(height, 1520);
    }

    #[test]
    fn a_window_taller_than_the_screen_gets_the_free_height() {
        let (_, height) = place_at_the_right(
            PhysicalPosition::new(0, 0),
            PhysicalSize::new(1366, 728),
            PhysicalSize::new(340, 760),
            8,
        );
        assert_eq!(height, 712);
    }
}
