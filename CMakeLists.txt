# For an image: a build with the target's own SDK, against a checkout of ivx-hmi (-DIVX_HMI=...). Needs libcurl, and
# nlohmann-json's header.
cmake_minimum_required(VERSION 3.25)
project(ivx_plugin_weather LANGUAGES C CXX)
if(NOT IVX_HMI)
    message(FATAL_ERROR "-DIVX_HMI=<a checkout of ivx-hmi> is required, for plugins/plugin.cmake")
endif()
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_SKIP_RPATH ON)
find_package(TheiaNode CONFIG REQUIRED)
find_package(Qt6 6.12 REQUIRED COMPONENTS Core)
find_path(NLOHMANN_JSON_INCLUDE nlohmann/json.hpp REQUIRED)
include(GNUInstallDirs)
add_subdirectory(${IVX_HMI}/plugins/common ${CMAKE_BINARY_DIR}/plugins_common)
add_subdirectory(${IVX_HMI}/plugins/common/net ${CMAKE_BINARY_DIR}/plugin_net)
add_subdirectory(${IVX_HMI}/vehicle ${CMAKE_BINARY_DIR}/vehicle)
include(${IVX_HMI}/plugins/plugin.cmake)
# Whom MET Norway can reach about this image's questions (README.md): the image says it. Without it the weather asks nobody.
set(IVX_WEATHER_CONTACT "" CACHE STRING "An address or a page of whoever runs this image")
if(NOT IVX_WEATHER_CONTACT)
    message(WARNING "IVX_WEATHER_CONTACT is empty: the weather will ask nobody and have no forecast")
endif()
ivx_plugin(weather PACKAGE weather NODE Weather IMPORTS ivx_plugin USES vehicle_observer
           SOURCES forecast/Forecast.cpp forecast/Source.cpp INCLUDES forecast ${NLOHMANN_JSON_INCLUDE}
           ENV IVX_WEATHER_CONTACT=${IVX_WEATHER_CONTACT})
target_link_libraries(weather PRIVATE plugin_net)

# For the emulator's image, never for a car's.
option(IVX_WEATHER_STANDIN "Build and install the weather service's stand-in" OFF)
if(IVX_WEATHER_STANDIN)
    find_package(Threads REQUIRED)
    add_executable(weather-standin standin/weather-standin.cpp)
    target_link_libraries(weather-standin PRIVATE plugin_net Threads::Threads)
    install(TARGETS weather-standin RUNTIME DESTINATION ${CMAKE_INSTALL_LIBEXECDIR}/ivx)
endif()
