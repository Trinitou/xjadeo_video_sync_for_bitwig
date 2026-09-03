# XJadeo Video Sync 0.4.0

## Быстрый запуск

1. Установите XJadeo 0.8.15 или новее с официальной страницы: <https://xjadeo.sourceforge.net/download.html>.
2. Перед работой запустите XJadeo с OSC-портом `12345`:
   - Windows: дважды щёлкните `launch XJadeo.bat`;
   - Linux: выполните `sh launch-xjadeo.sh`;
   - macOS: в Terminal выполните `sh launch-xjadeo.command`.
3. Откройте проект Bitwig.
4. В нижней панели окна включите **Studio I/O**, раскройте **XJadeo Video Sync**.
5. В поле **Path** вставьте полный путь к видеофайлу.
6. В **Frame Rate** выберите исходную частоту кадров видео.
7. Запустите или перемещайте транспорт Bitwig — XJadeo будет следовать за ним.

Если XJadeo был запущен после Bitwig, нажмите **Flush!**.

## Настройки проекта

- **Path** — абсолютный путь к видео. Значение сохраняется внутри проекта Bitwig.
- **Frame Rate** — частота кадров исходного файла. Для нестандартного значения выберите **Custom**.
- **Offset (h/min/s)** — сдвиг видео относительно начала проекта.
- **Loop** — зацикливание видео за его границами.

XJadeo обычно печатает исходную частоту кадров в своём окне:

![](resource/xjadeo-console-original-frame-rate.png)

## Общие настройки

Откройте **Dashboard → Settings → Controllers → XJadeo Video Sync** и нажмите кнопку с шестерёнкой:

- **Keep on top** — держать окно XJadeo поверх Bitwig;
- **Time display** — показать таймкод или номер кадра;
- **Flush!** — повторно отправить все данные в XJadeo.

## Аудио из видео

Если Bitwig умеет читать контейнер видео, перетащите файл в Arranger, поместите клип в `1.1.1.00` и выключите растяжение времени: **Mode → Raw**.

## Диагностика

- Видео не появилось: проверьте, что XJadeo запущен именно через комплектный launcher и слушает UDP `12345`, затем нажмите **Flush!**.
- Позиция постепенно расходится: проверьте **Frame Rate**. Значение должно совпадать с исходным FPS файла, а не с частотой монитора.
- Видео сдвинуто на постоянное время: скорректируйте **Offset**.
- После обновления скрипт не виден: перезапустите Bitwig и проверьте, что файл `.control.js` лежит в папке `Controller Scripts/XJadeo`.

## English quick start

Install XJadeo 0.8.15+, launch it with the included OS launcher, add **XJadeo → XJadeo Video Sync** under **Dashboard → Settings → Controllers**, then set the absolute video **Path** and source **Frame Rate** in the Studio I/O panel. Press **Flush!** if XJadeo was started after Bitwig.
