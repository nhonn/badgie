#pragma once

#include <ErrorReporting/HybridGlobalErrorsSpec.hpp>
#include <optional>

namespace margelo::nitro::app::errorreporting {

/** Forwards errors reported to nitro-core's `GlobalErrorHandler` to a JavaScript listener. */
class HybridGlobalErrors final : public HybridGlobalErrorsSpec {
public:
  static void setListener(const std::optional<Callback<void(const GlobalError&)>>& listener);
};

} // namespace margelo::nitro::app::errorreporting
