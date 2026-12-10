@echo off
rem Uso em desenvolvimento: roda direto do codigo-fonte. A versao distribuida usa src\dist\devrunner.bat.
java -Dfile.encoding=UTF-8 "%~dp0src\main\java\devrunner\DevRunner.java" %*
