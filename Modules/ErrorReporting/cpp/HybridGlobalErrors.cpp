#include "HybridGlobalErrors.hpp"
#include <NitroModules/GlobalErrorHandler.hpp>
#include <NitroModules/NitroTypeInfo.hpp>
#include <string>

namespace margelo::nitro::app::errorreporting {

static GlobalErrorSource toGlobalErrorSource(ErrorSource source) {
  switch (source) {
    case ErrorSource::JSCallback:
      return GlobalErrorSource::JSCALLBACK;
    case ErrorSource::NativeCallback:
      return GlobalErrorSource::NATIVECALLBACK;
    case ErrorSource::Microtask:
      return GlobalErrorSource::MICROTASK;
    case ErrorSource::Timer:
      return GlobalErrorSource::TIMER;
    case ErrorSource::AnimationFrame:
      return GlobalErrorSource::ANIMATIONFRAME;
    case ErrorSource::UICallback:
      return GlobalErrorSource::UICALLBACK;
  }
  return GlobalErrorSource::NATIVECALLBACK;
}

static std::string describe(const std::exception_ptr& error) {
  if (error == nullptr) return "Unknown error.";
  try {
    std::rethrow_exception(error);
  } catch (const std::exception& exception) {
    // A `jsi::JSError` describes itself as its message, a blank line, and its JavaScript stack.
    return exception.what();
  } catch (...) {
    return "Unknown " + TypeInfo::getCurrentExceptionName() + " error.";
  }
}

void HybridGlobalErrors::setListener(const std::optional<Callback<void(const GlobalError&)>>& listener) {
  if (!listener.has_value()) {
    GlobalErrorHandler::setListener(nullptr);
    return;
  }
  // Errors arrive on any thread; `callAndForget` delivers them on the JS thread.
  GlobalErrorHandler::setListener([callback = *listener](ErrorSource source, const std::exception_ptr& error) {
    callback.callAndForget(GlobalError(toGlobalErrorSource(source), describe(error)));
  });
}

} // namespace margelo::nitro::app::errorreporting
