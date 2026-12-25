@echo off
rem Construit l'AAB signe pour Google Play.
rem   build-aab.bat         build normal
rem   build-aab.bat clean   repart de zero (a utiliser la premiere fois ou apres une erreur native)
rem
rem Chemins longs : la compilation C++ depasse 260 caracteres dans ce dossier.
rem Il faut ninja >= 1.12 dans le CMake du SDK Android (le 1.10 fourni avec
rem CMake 3.22.1 ne gere pas les chemins longs) et LongPathsEnabled=1 dans Windows.
rem Ne pas passer par un lecteur "subst" : le codegen React Native refuse de
rem melanger deux lecteurs.
setlocal EnableDelayedExpansion

set "MOBILE=%~dp0"
if "%MOBILE:~-1%"=="\" set "MOBILE=%MOBILE:~0,-1%"
set "PROPS=%USERPROFILE%\.gradle\gradle.properties"
set "NINJA=%LOCALAPPDATA%\Android\Sdk\cmake\3.22.1\bin\ninja.exe"

rem 1. Verifie que la cle d'envoi est configuree (sinon Play refuserait l'AAB).
findstr /b /c:"CAMPUSIA_UPLOAD_STORE_FILE=" "%PROPS%" >nul 2>&1
if errorlevel 1 (
  echo [ERREUR] Cle d'envoi non configuree dans %PROPS%
  echo          Ajoute les 4 lignes CAMPUSIA_UPLOAD_... puis relance.
  exit /b 1
)

rem 2. Verifie la version de ninja (chemins longs).
if exist "%NINJA%" (
  for /f %%V in ('"%NINJA%" --version') do set "NINJA_VERSION=%%V"
  echo !NINJA_VERSION! | findstr /b /r "1\.1[2-9]\. 1\.[2-9][0-9]\. [2-9]\." >nul
  if errorlevel 1 (
    echo [ERREUR] ninja !NINJA_VERSION! ne gere pas les chemins longs.
    echo          Copie le ninja.exe de Sdk\cmake\4.x\bin dans Sdk\cmake\3.22.1\bin.
    exit /b 1
  )
)

pushd "%MOBILE%\android"

if /i "%~1"=="clean" (
  echo Nettoyage des anciens dossiers de compilation native...
  powershell -NoProfile -Command "Get-Item -Force '%MOBILE%\node_modules\*\android\.cxx','%MOBILE%\node_modules\@*\*\android\.cxx','%MOBILE%\node_modules\*\node_modules\*\android\.cxx','%MOBILE%\android\app\.cxx' -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue"
  call "%MOBILE%\android\gradlew.bat" clean
)

if not errorlevel 1 call "%MOBILE%\android\gradlew.bat" bundleRelease
set "RESULT=%ERRORLEVEL%"

popd

if not "%RESULT%"=="0" (
  echo.
  echo [ERREUR] Le build a echoue. Relance avec : build-aab.bat clean
  exit /b %RESULT%
)

if not exist "%MOBILE%\dist" mkdir "%MOBILE%\dist"
copy /y "%MOBILE%\android\app\build\outputs\bundle\release\app-release.aab" "%MOBILE%\dist\campusia.aab" >nul
echo.
echo AAB pret : %MOBILE%\dist\campusia.aab
endlocal
