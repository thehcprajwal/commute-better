<template>
<v-app>

  <v-app-bar color="#f5f7fa" elevation="0" height="80" style="border-bottom: 1px solid rgba(0,0,0,0.05);">
    <v-container class="d-flex align-center">
      <v-app-bar-title class="text-h4 font-weight-bold">
        <v-icon color="primary" size="36" class="mr-3">mdi-weather-lightning</v-icon>
        <span class="hero-title">{{ $t('brand.name') }}</span>
      </v-app-bar-title>
      <v-spacer></v-spacer>
      <v-btn
        variant="text"
        color="primary"
        class="text-none font-weight-semibold"
        :href="'mailto:' + $t('nav.contactEmail')"
        prepend-icon="mdi-email-outline"
      >
        {{ $t('nav.contactLabel') }}
      </v-btn>
    </v-container>
  </v-app-bar>

  <v-main>
    <!-- Hero Section -->
    <v-sheet class="hero-section" min-height="100vh">
      <v-container class="py-16" style="position: relative; z-index: 1;">
        <v-row align="center" min-height="80vh">
          <v-col cols="12" md="7">
            <h1 class="text-h2 font-weight-black text-white mb-6 section-title">
              {{ $t('hero.headline') }}
            </h1>

            <p class="text-h6 text-white mb-8" style="opacity: 0.9;">
              {{ $t('hero.subheadline') }}
            </p>

            <!-- Enhanced Subscription Form -->
            <v-card class="form-card pa-8" elevation="0">
              <v-form @submit.prevent="handleFormSubmit">
                <v-row>
                  <v-col cols="12">
                    <v-text-field
                      v-model="formData.email"
                      label="Your email"
                      placeholder="you@example.com"
                      type="email"
                      prepend-inner-icon="mdi-email-outline"
                      variant="outlined"
                      density="comfortable"
                      color="primary"
                      required
                    ></v-text-field>
                  </v-col>
                  <v-col cols="12" sm="6">
                    <v-select
                      v-model="formData.country"
                      label="Country"
                      :items="countryItems"
                      prepend-inner-icon="mdi-earth"
                      variant="outlined"
                      density="comfortable"
                      color="primary"
                      required
                    ></v-select>
                  </v-col>
                  <v-col cols="12" sm="6">
                    <v-select
                      v-model="formData.city"
                      label="City"
                      :items="cityItems"
                      prepend-inner-icon="mdi-city"
                      variant="outlined"
                      density="comfortable"
                      color="primary"
                      required
                    ></v-select>
                  </v-col>
                  <v-col cols="12">
                    <v-text-field
                      v-model="formData.homeAddress"
                      :label="$t('hero.form.home.label')"
                      :placeholder="$t('hero.form.home.placeholder')"
                      id="home-address-input"
                      prepend-inner-icon="mdi-home-outline"
                      variant="outlined"
                      density="comfortable"
                      color="primary"
                      required
                      :hint="googleMapsLoaded ? 'Start typing to see address suggestions' : 'Address search not available'"
                      :persistent-hint="true"
                      @blur="geocodeOnBlur('home')"
                    ></v-text-field>
                  </v-col>
                  <v-col cols="12">
                    <v-text-field
                      v-model="formData.workAddress"
                      :label="$t('hero.form.work.label')"
                      :placeholder="$t('hero.form.work.placeholder')"
                      id="work-address-input"
                      prepend-inner-icon="mdi-office-building-outline"
                      variant="outlined"
                      density="comfortable"
                      color="primary"
                      required
                      :hint="googleMapsLoaded ? 'Start typing to see address suggestions' : 'Address search not available'"
                      :persistent-hint="true"
                      @blur="geocodeOnBlur('work')"
                    ></v-text-field>
                  </v-col>
                  <v-col cols="12" sm="6">
                    <v-text-field
                      v-model="formData.departureTime"
                      :label="$t('hero.form.departure.label')"
                      type="time"
                      prepend-inner-icon="mdi-clock-outline"
                      variant="outlined"
                      density="comfortable"
                      color="primary"
                      required
                    ></v-text-field>
                  </v-col>
                  <v-col cols="12" sm="6">
                    <v-select
                      v-model="formData.transportMode"
                      :label="$t('hero.form.transport.label')"
                      :items="transportItems"
                      prepend-inner-icon="mdi-map-marker-path"
                      variant="outlined"
                      density="comfortable"
                      color="primary"
                      required
                    ></v-select>
                  </v-col>
                </v-row>

                <v-row class="mt-4">
                  <v-col cols="12" sm="6">
                    <v-btn
                      @click="handleFormSubmit"
                      color="primary"
                      size="x-large"
                      block
                      elevation="4"
                      class="font-weight-bold"
                      prepend-icon="mdi-weather-lightning"
                    >
                      {{ $t('hero.form.primaryCta') }}
                    </v-btn>
                  </v-col>
                  <v-col cols="12" sm="6">
                    <v-btn
                      @click="showEmailPreviewSection"
                      variant="outlined"
                      color="primary"
                      size="x-large"
                      block
                      prepend-icon="mdi-email-open-outline"
                    >
                      {{ $t('hero.form.secondaryCta') }}
                    </v-btn>
                  </v-col>
                </v-row>
              </v-form>

              <div class="mt-6">
                <p class="text-body-2 text-medium-emphasis mb-2">
                  <v-icon size="small" class="mr-1">mdi-shield-check</v-icon>
                  {{ $t('hero.footnote') }}
                </p>
              </div>
            </v-card>
          </v-col>

          <!-- Features Sidebar -->
          <v-col cols="12" md="5">
            <v-card class="pa-6" elevation="4">
              <h3 class="text-h5 font-weight-bold text-primary mb-4 section-title">
                {{ $t('sidebar.title') }}
              </h3>

              <v-list class="bg-transparent">
                <v-list-item class="px-0">
                  <template v-slot:prepend>
                    <v-icon color="primary">mdi-email</v-icon>
                  </template>
                  <v-list-item-title class="font-weight-medium">
                    {{ $t('sidebar.items.email.title') }}
                  </v-list-item-title>
                  <v-list-item-subtitle>
                    {{ $t('sidebar.items.email.subtitle') }}
                  </v-list-item-subtitle>
                </v-list-item>

                <v-list-item class="px-0">
                  <template v-slot:prepend>
                    <v-icon color="primary">mdi-weather-cloudy</v-icon>
                  </template>
                  <v-list-item-title class="font-weight-medium">
                    {{ $t('sidebar.items.forecast.title') }}
                  </v-list-item-title>
                  <v-list-item-subtitle>
                    {{ $t('sidebar.items.forecast.subtitle') }}
                  </v-list-item-subtitle>
                </v-list-item>

                <v-list-item class="px-0">
                  <template v-slot:prepend>
                    <v-icon color="primary">mdi-map-marker</v-icon>
                  </template>
                  <v-list-item-title class="font-weight-medium">
                    {{ $t('sidebar.items.route.title') }}
                  </v-list-item-title>
                  <v-list-item-subtitle>
                    {{ $t('sidebar.items.route.subtitle') }}
                  </v-list-item-subtitle>
                </v-list-item>
              </v-list>

              <v-alert type="info" variant="tonal" class="mt-4">
                <strong>{{ $t('sidebar.alert.title') }}</strong> {{ $t('sidebar.alert.body') }}
              </v-alert>
            </v-card>
          </v-col>
        </v-row>
      </v-container>
    </v-sheet>

    <!-- Features Section -->
    <v-container class="py-16">
      <v-row justify="center">
        <v-col cols="12" class="text-center mb-8">
          <h2 class="text-h3 font-weight-bold mb-4 section-title">
            {{ $t('features.title') }}
          </h2>
          <p class="text-h6 text-medium-emphasis">
            {{ $t('features.subtitle') }}
          </p>
        </v-col>
      </v-row>

      <v-row justify="center">
        <v-col cols="12" sm="6" md="4">
          <v-card class="text-center pa-6 h-100" elevation="2">
            <v-icon size="48" color="primary" class="mb-4">mdi-map-marker</v-icon>
            <h3 class="text-h6 font-weight-bold mb-3 section-title">
              {{ $t('features.cards.locations.title') }}
            </h3>
            <p class="text-body-2 text-medium-emphasis">
              {{ $t('features.cards.locations.description') }}
            </p>
          </v-card>
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-card class="text-center pa-6 h-100" elevation="2">
            <v-icon size="48" color="primary" class="mb-4">mdi-weather-cloudy</v-icon>
            <h3 class="text-h6 font-weight-bold mb-3 section-title">
              {{ $t('features.cards.forecasts.title') }}
            </h3>
            <p class="text-body-2 text-medium-emphasis">
              {{ $t('features.cards.forecasts.description') }}
            </p>
          </v-card>
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-card class="text-center pa-6 h-100" elevation="2">
            <v-icon size="48" color="primary" class="mb-4">mdi-email</v-icon>
            <h3 class="text-h6 font-weight-bold mb-3 section-title">
              {{ $t('features.cards.plan.title') }}
            </h3>
            <p class="text-body-2 text-medium-emphasis">
              {{ $t('features.cards.plan.description') }}
            </p>
          </v-card>
        </v-col>
      </v-row>
    </v-container>

    <!-- Benefits Section -->
    <v-sheet color="#f5f7fa" class="py-16">
      <v-container>
        <v-row justify="center">
          <v-col cols="12" md="8" class="text-center">
            <h2 class="text-h3 font-weight-bold mb-4 section-title">
              {{ $t('benefits.title') }}
            </h2>
            <p class="text-h6 text-medium-emphasis mb-8">
              {{ $t('benefits.subtitle') }}
            </p>

            <v-row>
              <v-col cols="12" md="6">
                <v-card class="pa-6" elevation="2">
                  <v-icon size="48" color="primary" class="mb-4">mdi-check-circle</v-icon>
                  <h3 class="text-h6 font-weight-bold mb-3 section-title">
                    {{ $t('benefits.items.noSpam.title') }}
                  </h3>
                  <p class="text-body-2 text-medium-emphasis">
                    {{ $t('benefits.items.noSpam.description') }}
                  </p>
                </v-card>
              </v-col>
              <v-col cols="12" md="6">
                <v-card class="pa-6" elevation="2">
                  <v-icon size="48" color="primary" class="mb-4">mdi-lightning-bolt</v-icon>
                  <h3 class="text-h6 font-weight-bold mb-3 section-title">
                    {{ $t('benefits.items.fast.title') }}
                  </h3>
                  <p class="text-body-2 text-medium-emphasis">
                    {{ $t('benefits.items.fast.description') }}
                  </p>
                </v-card>
              </v-col>
            </v-row>
          </v-col>
        </v-row>
      </v-container>
    </v-sheet>

    <!-- Email Preview Section -->
    <v-container id="email-preview-section" class="py-16" v-show="showEmailPreview">
      <v-row justify="center">
        <v-col cols="12" md="10" lg="8">
          <div class="text-center mb-8">
            <h2 class="section-title text-h3 mb-4">
              {{ $t('emailPreview.title') }}
            </h2>
            <p class="text-h6 text-medium-emphasis">
              {{ $t('emailPreview.subtitle') }}
            </p>
          </div>

          <v-card elevation="8" class="email-mockup" style="max-width: 800px; margin: 0 auto;">
            <!-- Email Header Bar -->
            <div class="d-flex justify-space-between align-center pa-4" style="background: #f8fafc; border-bottom: 1px solid #e2e8f0;">
              <h3 class="text-h6 font-weight-medium text-grey-darken-2">
                {{ $t('emailPreview.cardTitle') }}
              </h3>
              <v-btn-toggle v-model="activeTab" mandatory color="primary" density="compact" variant="outlined">
                <v-btn value="morning" size="small">
                  {{ $t('emailPreview.tabs.morning') }}
                </v-btn>
                <v-btn value="afternoon" size="small">
                  {{ $t('emailPreview.tabs.afternoon') }}
                </v-btn>
              </v-btn-toggle>
            </div>

            <!-- Email Metadata -->
            <div class="pa-4" style="background: #ffffff; border-bottom: 1px solid #f1f5f9;">
              <p class="text-body-2 text-grey-darken-1 mb-1">
                <strong>{{ $t('emailPreview.meta.from') }}</strong> Commute Better &lt;alerts@commutebetter.app&gt;
              </p>
              <p class="text-body-2 text-grey-darken-1 mb-0">
                <strong>{{ $t('emailPreview.meta.subject') }}</strong>
                {{ activeTab === 'morning' ? $t('emailPreview.subject.morning') : $t('emailPreview.subject.afternoon') }}
              </p>
            </div>

            <!-- Email Content -->
            <div class="pa-6" style="background: #ffffff;">
              <!-- Main Alert -->
              <div
                class="pa-4 mb-6 d-flex align-center"
                :style="activeTab === 'morning'
                  ? 'background: #dcfce7; border-left: 4px solid #16a34a; border-radius: 8px;'
                  : 'background: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 8px;'"
              >
                <v-icon :color="activeTab === 'morning' ? 'success' : 'warning'" size="24" class="mr-3">
                  {{ activeTab === 'morning' ? 'mdi-check-circle' : 'mdi-alert-circle' }}
                </v-icon>
                <div>
                  <h4
                    class="text-h6 font-weight-bold mb-1"
                    :class="activeTab === 'morning' ? 'text-green-darken-2' : 'text-orange-darken-2'"
                  >
                    {{ activeTab === 'morning'
                      ? $t('emailPreview.alert.morning.title')
                      : $t('emailPreview.alert.afternoon.title')
                    }}
                  </h4>
                  <p
                    class="text-body-1 mb-0"
                    :class="activeTab === 'morning' ? 'text-green-darken-1' : 'text-orange-darken-1'"
                  >
                    {{ activeTab === 'morning'
                      ? $t('emailPreview.alert.morning.body')
                      : $t('emailPreview.alert.afternoon.body')
                    }}
                  </p>
                </div>
              </div>

              <!-- Route Conditions -->
              <h4 class="text-h6 font-weight-bold mb-4 text-grey-darken-2">
                {{ $t('emailPreview.table.title') }}
              </h4>

              <v-card variant="outlined" class="mb-6" style="border: 1px solid #e2e8f0;">
                <v-table density="compact" style="background: #ffffff;">
                  <thead style="background: #f8fafc;">
                    <tr>
                      <th class="text-left font-weight-bold text-grey-darken-2 pa-3">
                        {{ $t('emailPreview.table.headers.location') }}
                      </th>
                      <th class="text-left font-weight-bold text-grey-darken-2 pa-3">
                        {{ $t('emailPreview.table.headers.time') }}
                      </th>
                      <th class="text-left font-weight-bold text-grey-darken-2 pa-3">
                        {{ $t('emailPreview.table.headers.weather') }}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td class="pa-3">
                        <strong>{{ $t('emailPreview.table.rows.home.label') }}</strong>
                      </td>
                      <td class="pa-3">{{ $t('emailPreview.table.rows.home.time') }}</td>
                      <td class="pa-3">{{ $t('emailPreview.table.rows.home.conditions') }}</td>
                    </tr>
                    <tr style="background: #fafbfc;">
                      <td class="pa-3">
                        <strong>{{ $t('emailPreview.table.rows.midpoint.label') }}</strong>
                      </td>
                      <td class="pa-3">{{ $t('emailPreview.table.rows.midpoint.time') }}</td>
                      <td class="pa-3">{{ $t('emailPreview.table.rows.midpoint.conditions') }}</td>
                    </tr>
                    <tr>
                      <td class="pa-3">
                        <strong>{{ $t('emailPreview.table.rows.work.label') }}</strong>
                      </td>
                      <td class="pa-3">{{ $t('emailPreview.table.rows.work.time') }}</td>
                      <td class="pa-3">{{ $t('emailPreview.table.rows.work.conditions') }}</td>
                    </tr>
                  </tbody>
                </v-table>
              </v-card>

              <!-- Footer Info -->
              <div class="d-flex justify-space-between align-center">
                <div>
                  <p class="text-body-2 text-grey-darken-1 mb-1 d-flex align-center">
                    <v-icon size="16" class="mr-2">mdi-clock-outline</v-icon>
                    {{ $t('emailPreview.summary.departureLabel') }}
                    <strong class="ml-1">{{ $t('emailPreview.summary.departureValue') }}</strong>
                  </p>
                  <p class="text-body-2 text-grey-darken-1 mb-0 d-flex align-center">
                    <v-icon size="16" class="mr-2">mdi-car</v-icon>
                    {{ $t('emailPreview.summary.travelTimeLabel') }}
                    <strong class="ml-1">{{ $t('emailPreview.summary.travelTimeValue') }}</strong>
                  </p>
                </div>
                <v-btn color="primary" variant="outlined" size="small" style="text-transform: uppercase; font-weight: 600;">
                  {{ $t('emailPreview.summary.cta') }}
                </v-btn>
              </div>
            </div>
          </v-card>
        </v-col>
      </v-row>
    </v-container>
  </v-main>

  <!-- Footer -->
  <v-footer class="bg-grey-lighten-4 pa-6">
    <v-container>
      <v-row align="center">
        <v-col cols="12" md="6">
          <div class="d-flex align-center">
            <v-icon class="mr-2">mdi-weather-cloudy</v-icon>
            <span class="font-weight-bold">{{ $t('brand.name') }}</span>
          </div>
          <p class="text-body-2 mt-1 mb-0 text-medium-emphasis">
            {{ $t('footer.tagline') }}
          </p>
        </v-col>
        <v-col cols="12" md="6" class="text-md-right">
          <v-btn variant="text" size="small">{{ $t('footer.privacy') }}</v-btn>
          <v-btn variant="text" size="small">{{ $t('footer.help') }}</v-btn>
        </v-col>
      </v-row>
    </v-container>
  </v-footer>
</v-app>
</template>

<script>
import { GoogleMapsMixin } from './components/GoogleMapsMixin.js';

export default {
  name: 'App',
  mixins: [GoogleMapsMixin],
  data() {
    return {
      activeTab: 'morning',
      showEmailPreview: false,
      formData: {
        email: '',
        country: 'IN',
        city: 'Bengaluru',
        homeAddress: '',
        workAddress: '',
        departureTime: '',
        transportMode: 'driving'
      }
    }
  },
  computed: {
    countryItems() {
      return [
        { title: 'India', value: 'IN' },
        { title: 'United States', value: 'US' },
        { title: 'United Kingdom', value: 'GB' },
        { title: 'Canada', value: 'CA' },
        { title: 'Australia', value: 'AU' },
        { title: 'Singapore', value: 'SG' },
        { title: 'United Arab Emirates', value: 'AE' }
      ]
    },
    cityItems() {
      if (this.formData.country === 'IN') {
        return [
          { title: 'Bengaluru', value: 'Bengaluru' },
          { title: 'Mumbai', value: 'Mumbai' },
          { title: 'Delhi', value: 'Delhi' },
          { title: 'Chennai', value: 'Chennai' },
          { title: 'Hyderabad', value: 'Hyderabad' },
          { title: 'Pune', value: 'Pune' },
          { title: 'Kolkata', value: 'Kolkata' },
          { title: 'Ahmedabad', value: 'Ahmedabad' },
          { title: 'Jaipur', value: 'Jaipur' },
          { title: 'Surat', value: 'Surat' }
        ]
      } else if (this.formData.country === 'US') {
        return [
          { title: 'New York', value: 'New York' },
          { title: 'Los Angeles', value: 'Los Angeles' },
          { title: 'Chicago', value: 'Chicago' },
          { title: 'Houston', value: 'Houston' },
          { title: 'Phoenix', value: 'Phoenix' },
          { title: 'Philadelphia', value: 'Philadelphia' },
          { title: 'San Antonio', value: 'San Antonio' },
          { title: 'San Diego', value: 'San Diego' },
          { title: 'Dallas', value: 'Dallas' },
          { title: 'San Jose', value: 'San Jose' }
        ]
      } else {
        return [
          { title: 'Enter manually', value: '' }
        ]
      }
    },
    transportItems() {
      return [
        { title: this.$t('hero.form.transport.items.driving'), value: 'driving' },
        { title: this.$t('hero.form.transport.items.transit'), value: 'transit' },
        { title: this.$t('hero.form.transport.items.walking'), value: 'walking' },
        { title: this.$t('hero.form.transport.items.cycling'), value: 'cycling' }
      ]
    }
  },
  methods: {
    async geocodeOnBlur(field) {
      try {
        const key = field + 'Address'
        const value = this.formData[key]
        if (!value || value.includes(',')) return

        // Build query with city context for better results
        const query = this.formData.city ? `${value}, ${this.formData.city}` : value
        const result = await this.geocodeAddress(query)

        // Save as coordinates string for backend
        this.formData[key] = `${result.latitude},${result.longitude}`
        // Keep selected place metadata
        this.selectedPlaces[field] = {
          address: result.formattedAddress,
          coordinates: { latitude: result.latitude, longitude: result.longitude },
          placeId: undefined
        }
        console.log(`Geocoded ${field}:`, this.formData[key])
      } catch (e) {
        console.warn('Geocode failed:', e)
      }
    },
    async handleFormSubmit() {
      try {
        console.log('Submitting form:', this.formData)

        // Validate that we have selected places with coordinates
        if (!this.selectedPlaces.home?.coordinates || !this.selectedPlaces.work?.coordinates) {
          alert('Please select both home and work locations from the autocomplete suggestions');
          return;
        }

        // Build coordinates strings from selectedPlaces
        const homeCoords = `${this.selectedPlaces.home.coordinates.latitude},${this.selectedPlaces.home.coordinates.longitude}`;
        const workCoords = `${this.selectedPlaces.work.coordinates.latitude},${this.selectedPlaces.work.coordinates.longitude}`;

        // Submit to backend API
        const response = await fetch('http://localhost:3000/api/subscribe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: this.formData.email,
            home: homeCoords,
            work: workCoords,
            departureTime: this.formData.departureTime,
            transportMode: this.formData.transportMode
          })
        });

        const result = await response.json();

        if (result.success) {
          alert(this.$t('notifications.success'));
          this.formData = {
            email: '',
            country: 'IN',
            city: 'Bengaluru',
            homeAddress: '',
            workAddress: '',
            departureTime: '',
            transportMode: 'driving'
          };
          // Clear selected places
          this.selectedPlaces = { home: null, work: null };
        } else {
          alert(result.message || this.$t('notifications.error'));
        }
      } catch (error) {
        console.error('Submission error:', error);
        alert(this.$t('notifications.error'));
      }
    },
    showEmailPreviewSection() {
      this.showEmailPreview = true;
      this.$nextTick(() => {
        document.getElementById('email-preview-section').scrollIntoView({
          behavior: 'smooth'
        });
      });
    }
  },
  mounted() {
    // Initialize autocomplete after component mounts
    this.$nextTick(() => {
      this.initializeAutocomplete('home-address-input', 'home');
      this.initializeAutocomplete('work-address-input', 'work');
    });
  }
}
</script>

<style scoped>
/* Import custom fonts */
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&family=Elms+Sans:wght@400;500;600;700;800&family=Nunito:wght@400;500;600;700;800;900&display=swap');

/* Font configuration */
.v-application {
  font-family: 'Montserrat', sans-serif !important;
}

.hero-title {
  font-family: 'Nunito', sans-serif !important;
  font-weight: 800 !important;
}

.section-title {
  font-family: 'Elms Sans', sans-serif !important;
  font-weight: 700 !important;
}

/* Header and footer font */
.v-app-bar-title {
  font-family: 'Nunito', sans-serif !important;
}

.v-footer {
  font-family: 'Nunito', sans-serif !important;
}

/* Hero section - using Vuetify colors */
.hero-section {
  background: linear-gradient(135deg, rgb(var(--v-theme-primary)) 0%, rgb(var(--v-theme-secondary)) 100%);
}

/* Rounder card borders */
.v-card {
  border-radius: 32px !important;
  transition: transform 0.2s ease;
}

.v-card:hover {
  transform: translateY(-2px);
}

/* Form card styling */
.form-card {
  border-radius: 32px !important;
}

/* Email mockup styling */
.email-mockup {
  border-radius: 32px !important;
}

/* Page background */
body {
  background-color: #f5f7fa !important;
}

.v-main {
  background-color: #f5f7fa !important;
}
</style>
