@echo off
rem DevRunner: requer JDK 17+ no PATH. Dados em %USERPROFILE%\.devrunner (ou na variavel DEVRUNNER_HOME).
java -Dfile.encoding=UTF-8 -jar "%~dp0devrunner.jar" %*
